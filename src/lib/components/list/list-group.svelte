<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { ListContext } from './context';
	import type { ListGroupProps } from './types';

	let {
		as = 'div',
		base = undefined,
		children = undefined,
		...restProps
	}: ListGroupProps = $props();

	// Polymorphic by contract (`ListGroupProps<E, B>`), so it dispatches: `as` and `base` stay honoured.
	const list = ListContext.get();
	const el = Kernel.element(() => restProps, {
		preset: 'list.group',
		class: 'rounded-b-inherit rounded-t-inherit border-border flex flex-col',
		layer: () => list?.presets?.group,
		as: () => as,
		base: () => base
	});
	const leaf = Kernel.render(el);
</script>

{@render leaf(el, children)}
