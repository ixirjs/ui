<script lang="ts" generics="T extends HtmlElementTagName = 'div', B extends Base = Base">
	import { Content } from '$ixirjs/ui/components/popover/atoms';
	import type { AnchorSize, PopoverContentProps } from '$ixirjs/ui/components/popover';
	import type { Base, ComponentBase, HtmlElementTagName } from '$ixirjs/ui/authoring';
	import { Root } from '$ixirjs/ui/components/list/atoms';
	import { DropdownMenuContext, committedId, menuKeydown } from './bond.svelte';
	import { takeLanding } from './landing';

	const bond = DropdownMenuContext.getOrThrow(
		'<DropdownMenu.Content /> must be used within a <DropdownMenu.Root />'
	);

	// Thin wrapper over popover Content (shares the popover context key, resolves preset as
	// `<family>.content`); supplies the menu container ARIA, the roving/typeahead keydown and this
	// family's own defaults, and forwards `preset`.
	let {
		class: klass = '',
		as = 'ul' as T,
		base = Root as unknown as B,
		preset = undefined,
		minWidth = 'var(--sa-anchor-width)' as AnchorSize,
		children = undefined,
		onkeydown = undefined,
		onmount = undefined,
		...restProps
	}: PopoverContentProps<T, B> = $props();

	// The surface focuses itself one task after it mounts. A menu then hands focus on to its
	// highlighted item (the first, or the last after ArrowUp opened it); a listbox never holds focus, so when nothing inside took
	// it (no query input), it goes back to the trigger — the select-only combobox.
	function mount(node: HTMLDivElement) {
		const cleanup = onmount?.(node as never);
		setTimeout(() => {
			const edge = takeLanding(bond);
			if (!bond.isOpen) return;
			if (bond.profile.selection) {
				if (document.activeElement === bond.element('overlay')) bond.element('trigger')?.focus();
				// Arrow keys start from the committed option, shown in view.
				const committed = committedId(bond);
				if (bond.roving.activeId === null && committed !== undefined) bond.roving.goto(committed);
				bond.roving.activeItem?.element?.scrollIntoView({ block: 'nearest' });
				return;
			}
			if (bond.roving.activeId === null) bond.roving[edge]();
			bond.roving.activeItem?.element?.focus();
		});
		return cleanup;
	}

	// What `rovingCapability`'s container projection, `navigationCapability` and
	// `typeaheadCapability` used to put on the content element, written literally.
	const navigate = menuKeydown(bond);
	function keydown(event: KeyboardEvent) {
		(onkeydown as ((event: KeyboardEvent) => void) | undefined)?.(event);
		if (event.defaultPrevented) return;
		// Tab closes the popup instead of walking its items (or the surface's focus trap); the
		// positioned root then restores focus to the trigger.
		if (event.key === 'Tab') {
			event.preventDefault();
			bond.close();
			return;
		}
		navigate(event);
	}
	// No `aria-activedescendant` here: a menu moves real focus onto its items, and a listbox names
	// its option from the element that keeps focus (the select trigger, the query or control input).
	const containerAttrs = $derived.by(() => {
		const { 'aria-activedescendant': _, ...attrs } = bond.contentAttrs;
		return attrs;
	});
</script>

<!-- `base` is still the generic `B` at this point, and Content's `BasePropsOf<B>` is a conditional
     that nothing is assignable to while `B` is unresolved. Widening to the concrete base union
     discharges it; the forwarded runtime value is unchanged. -->
<Content
	{as}
	base={base as ComponentBase}
	{preset}
	{minWidth}
	class={['overflow-hidden p-0', '$preset', klass]}
	{...containerAttrs}
	onkeydown={keydown}
	onmount={mount}
	{...restProps as PopoverContentProps<'div'>}
>
	{@render children?.({ popover: bond })}
</Content>
