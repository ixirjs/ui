<script lang="ts">
	import { tabHeader } from './recipes.svelte';
	import type { TabHeaderProps } from '$ixirjs/ui/components/tabs/types';

	// `as`/`base` stay in the props, where the recipe reads them and the Kernel keeps them off the
	// element.
	let { children, ...restProps }: TabHeaderProps = $props();
	// Bound once, in the recipe: an identifier callee compiles to a direct call — no snippet block,
	// no anchor.
	const { el, leaf, args } = tabHeader(() => restProps);
</script>

{@render leaf(el, children, args)}
