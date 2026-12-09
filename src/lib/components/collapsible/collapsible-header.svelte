<script lang="ts">
	import { collapsibleHeader } from './recipes.svelte';
	import type { CollapsibleHeaderProps } from './types';

	let {
		as = undefined,
		base = undefined,
		children = undefined,
		...restProps
	}: CollapsibleHeaderProps = $props();
	// Bound once, in the recipe: `{@render leaf(...)}` with a plain identifier compiles to a direct
	// call on both platforms — no snippet block, no hydration anchor.
	const { el, leaf, args } = collapsibleHeader(() => restProps, undefined, {
		as: () => as,
		base: () => base
	});
</script>

{@render leaf(el, children, args)}
