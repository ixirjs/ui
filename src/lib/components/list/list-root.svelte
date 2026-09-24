<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { ListContext } from './context';
	import type { ListRootProps } from './types';

	let {
		as = 'ul',
		base = undefined,
		presets = undefined,
		children = undefined,
		...restProps
	}: ListRootProps = $props();

	ListContext.share({
		get presets() {
			return presets;
		}
	});

	// Polymorphic by contract (`ListRootProps<E, B>`), so it dispatches: `as` and `base` stay honoured.
	const el = Kernel.element(() => restProps, {
		preset: 'list.root',
		class: 'flex flex-col',
		layer: () => presets?.root,
		as: () => as,
		base: () => base
	});
	const leaf = Kernel.render(el);
</script>

{@render leaf(el, children)}
