<script lang="ts">
	import { type IconProps } from '$ixirjs/ui/components/icon';
	import { ICON_CLASS } from '$ixirjs/ui/components/icon/icon-class';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { InputContext } from './bond.svelte';

	let {
		src = undefined,
		as = 'div',
		base = undefined,
		children = undefined,
		...restProps
	}: IconProps = $props();

	// Optional context: a bare <Input.Icon> has no root to take a layer from. The consumer's own
	// `presetLayer` still wins, since the seam applies it after the part's layer.
	const bond = InputContext.get();

	// Renders the icon element itself rather than mounting `<Icon>` (one boundary and a props spread
	// less per field). The input's own classes sit after the icon's base and before the preset; a
	// consumer `preset` still replaces `input.icon`.
	const el = Kernel.element(() => restProps, {
		preset: 'input.icon',
		class: ICON_CLASS,
		as: () => as,
		base: () => base,
		layer: () => bond?.props.presets?.icon,
		attrs: () => ({
			class:
				'flex aspect-square h-full items-center justify-center bg-transparent text-sm leading-0 size-4 p-0'
		})
	});
	// Polymorphic by contract (`IconProps`), so it dispatches like `Icon` does.
	const leaf = Kernel.render(el);
	const bodyArg = {};
</script>

{@render leaf(el, src ? sourceSnippet : children, bodyArg)}

{#snippet sourceSnippet()}
	{@const Src = src}
	<Src />
{/snippet}
