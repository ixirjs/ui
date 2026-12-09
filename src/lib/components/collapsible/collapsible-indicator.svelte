<script lang="ts">
	import { defaultIndicator } from './indicator-fallback.svelte';
	import { collapsibleIndicator } from './recipes.svelte';
	import type { CollapsibleIndicatorProps } from './types';

	let {
		animate = undefined,
		as = undefined,
		base = undefined,
		children = undefined,
		...restProps
	}: CollapsibleIndicatorProps = $props();
	// Bound once, in the recipe: `{@render leaf(...)}` with a plain identifier compiles to a direct
	// call on both platforms — no snippet block, no hydration anchor.
	const { el, leaf, args } = collapsibleIndicator(() => restProps, undefined, {
		as: () => as,
		base: () => base,
		animate: () => animate
	});
</script>

{@render leaf(el, children ?? defaultIndicator, args)}
