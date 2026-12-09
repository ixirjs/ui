<script lang="ts">
	import { popoverTrigger } from './recipes.svelte';
	import type { PopoverTriggerProps } from './types';

	let {
		as = 'button',
		base = undefined,
		children = undefined,
		...restProps
	}: PopoverTriggerProps<'button'> = $props();

	const { el, leaf, args } = popoverTrigger(() => restProps, undefined, undefined, {
		as: () => as,
		base: () => base
	});
</script>

{@render leaf(el, children, args)}
