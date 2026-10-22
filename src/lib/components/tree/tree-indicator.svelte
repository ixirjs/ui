<script lang="ts">
	import { treeBond, treeIndicator } from './recipes.svelte';
	import type { TreeIndicatorProps } from './types';

	// `open` mirrors the node and never reaches the element; `as`/`base` stay in the props, where
	// the recipe reads them and the Kernel keeps them off the element.
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	let {
		open = $bindable(false),
		children = undefined,
		...restProps
	}: TreeIndicatorProps = $props();
	const bond = treeBond('Indicator');
	// Bound once, in the recipe: `{@render leaf(...)}` with a plain identifier compiles to a direct
	// call on both platforms — no snippet block, no hydration anchor.
	const { el, leaf, args } = treeIndicator(() => restProps, bond);
</script>

{@render leaf(el, children, args)}
