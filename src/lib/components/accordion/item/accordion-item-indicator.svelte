<script lang="ts">
	import { defaultIndicator } from './indicator-fallback.svelte';
	import { accordionItemIndicator } from './recipes.svelte';
	import type { AccordionItemIndicatorProps } from './types';

	let { children = undefined, ...restProps }: AccordionItemIndicatorProps = $props();
	const { el, leaf, args } = accordionItemIndicator(() => restProps);
</script>

{@render leaf(el, children ? consumerIndicator : defaultIndicator)}

{#snippet consumerIndicator()}
	{@render children?.(args)}
{/snippet}
