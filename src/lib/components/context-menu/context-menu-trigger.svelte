<script lang="ts" generics="E extends HtmlElementTagName = 'button', B extends Base = Base">
	import type { Base, BasePropsOf, HtmlElementTagName } from '$ixirjs/ui/authoring';
	import { Trigger } from '$ixirjs/ui/components/dropdown-menu/atoms';
	import type { DropdownMenuTriggerProps } from '$ixirjs/ui/components/dropdown-menu/types';
	import { ContextMenuContext } from './bond.svelte';
	import type { ContextMenuTriggerProps } from './types';

	const bond = ContextMenuContext.getOrThrow(
		'<ContextMenu.Trigger /> must be used within a <ContextMenu.Root />'
	);

	let {
		preset = undefined,
		oncontextmenu = undefined,
		class: klass = '',
		...restProps
	}: ContextMenuTriggerProps<E, B> & BasePropsOf<B> = $props();

	// No click handler: the context-menu profile already keeps a left click from toggling
	// (`triggerToggles`), and cancelling the click here killed every link inside the target.

	// Plain `MouseEvent`, cast on forward: annotating the intersection here would pin
	// `currentTarget` to this component's `E`, which no longer matches the inner trigger's own.
	function handleContextMenu(ev: MouseEvent) {
		oncontextmenu?.(ev as Parameters<NonNullable<typeof oncontextmenu>>[0]);
		if (ev.defaultPrevented) return;
		ev.preventDefault();

		bond.virtualElement = {
			getBoundingClientRect: () =>
				({
					width: 0,
					height: 0,
					x: ev.clientX,
					y: ev.clientY,
					top: ev.clientY,
					left: ev.clientX,
					right: ev.clientX,
					bottom: ev.clientY
				}) as DOMRect
		};

		bond.stageOpenChange({ event: ev, reason: 'context-menu' });
		bond.open();
		// Focus lands on the first item (roving tabindex), as it does for a menu button. Re-opened at
		// a new spot the content is already mounted and will not focus it, so move focus here too.
		if (bond.isOpen) {
			bond.roving.first();
			bond.roving.activeItem?.element?.focus();
		}
	}
</script>

<Trigger
	class={['cursor-context-menu', klass]}
	{preset}
	oncontextmenu={handleContextMenu}
	{...restProps as DropdownMenuTriggerProps<E, B>}
/>
