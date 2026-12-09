<script lang="ts">
	import { toastTitle } from './recipes.svelte';
	import type { ToastTitleProps } from './types';

	// `as` and `base` stay in the rest props: the recipe reads them there, as a fused call site passes them.
	let { children = undefined, ...restProps }: ToastTitleProps = $props();
	const { el, leaf, args } = toastTitle(() => restProps);
</script>

{@render leaf(el, children, args)}
