<script lang="ts">
	import { tabDescription } from './recipes.svelte';
	import type { TabDescriptionProps } from '$ixirjs/ui/components/tabs/types';

	let { children, ...restProps }: TabDescriptionProps = $props();
	// Bound once, in the recipe: an identifier callee compiles to a direct call — no snippet block,
	// no anchor.
	const { el, leaf, args } = tabDescription(() => restProps);
</script>

{@render leaf(el, children, args)}
