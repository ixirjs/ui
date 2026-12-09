<script lang="ts">
	import { toastDescription } from './recipes.svelte';
	import type { ToastDescriptionProps } from './types';

	// `as` and `base` stay in the rest props: the recipe reads them there, as a fused call site passes them.
	let { children = undefined, ...restProps }: ToastDescriptionProps = $props();
	const { el, leaf, args } = toastDescription(() => restProps);
</script>

{@render leaf(el, children, args)}
