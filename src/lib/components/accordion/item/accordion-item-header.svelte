<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { AccordionItemContext } from './bond.svelte';
	import type { AccordionItemHeaderProps } from './types';

	let { children = undefined, ...restProps }: AccordionItemHeaderProps = $props();
	const bond = AccordionItemContext.getOrThrow(
		'<AccordionItem.Header /> must be used within an <AccordionItem.Root />'
	);

	// APG accordion: the button's click toggles — a primary press, or Enter/Space through the
	// button's own activation — so a right-click or a touch that scrolls does not. Arrows and
	// Home/End move focus and nothing else.
	function onclick(event: MouseEvent) {
		if (event.defaultPrevented || bond.isDisabled) return;
		bond.toggle();
	}
	function onkeydown(event: KeyboardEvent) {
		if (event.defaultPrevented) return;
		if (bond.parent.move(bond, event.key)) event.preventDefault();
	}
	function onfocus() {
		bond.parent.notifyFocused(bond.id);
	}

	// Gated per header: `isOpen` reads the root's value list and `isTabStop` its roving stop, so a
	// toggle or an arrow re-resolves the headers whose boolean flipped, not every sibling.
	const open = $derived(bond.isOpen);
	const tabStop = $derived(bond.parent.isTabStop(bond));

	const el = Kernel.element(() => restProps, {
		preset: 'accordion.item.header',
		class: 'border-border relative box-border flex w-full cursor-pointer items-center',
		state: bond,
		layer: () => bond.props.presets?.header,
		attrs: () => {
			const disabled = bond.isDisabled;
			const attrs: Record<string, unknown> = {
				id: bond.headerId,
				type: 'button',
				'aria-expanded': open,
				'data-state': open ? 'open' : 'closed',
				tabindex: tabStop ? 0 : -1,
				onclick,
				onkeydown,
				onfocus
			};
			if (open) attrs['aria-controls'] = bond.bodyId;
			if (disabled) {
				attrs['aria-disabled'] = true;
				attrs.disabled = true;
			}
			return attrs;
		}
	});
</script>

<button {...el.attrs}>{@render children?.({ accordionItem: bond })}</button>
