<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { PresetModuleName } from '$ixirjs/ui/preset';
	import { rotateOnOpen } from '$ixirjs/ui/authoring';
	import { Icon } from '$ixirjs/ui/components/icon';
	import IconArrowDown from '$ixirjs/ui/icons/icon-arrow-down.svelte';
	import { PopoverContext } from './bond.svelte';
	import type { PopoverIndicatorProps } from './types';

	const bond = PopoverContext.getOrThrow('<Popover.Indicator /> must be used within a <Popover />');

	let {
		as = undefined,
		base = undefined,
		children = undefined,
		...restProps
	}: PopoverIndicatorProps = $props();

	const id = Kernel.id(bond.id, `${bond.name}-indicator`);
	const release = bond.attachPart('indicator', id);
	$effect(() => release);

	// An attachment on the icon, not its legacy `animate` prop: that one escalated the icon to
	// `HtmlElement` and left every toggle's filled animation stacked on the element.
	const rotate = rotateOnOpen(() => bond.isOpen, 180, { duration: 0.2 });

	const bodyArg = { popover: bond };
	const el = Kernel.element(() => restProps, {
		preset: `${bond.name}.indicator` as PresetModuleName,
		class: 'border-border flex h-5 items-center justify-center',
		state: bond,
		as: () => as,
		base: () => base,
		layer: () => bond.props.presets?.indicator,
		attrs: () => ({ id, 'aria-hidden': true, 'aria-live': bond.isOpen ? 'polite' : 'off' })
	});
	const leaf = Kernel.render(el);
</script>

{@render leaf(el, children ?? fallback, bodyArg)}

{#snippet fallback()}
	<Icon class="h-full" src={IconArrowDown} {@attach rotate} />
{/snippet}
