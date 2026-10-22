<script lang="ts">
	import { accordionItemBody } from './recipes.svelte';
	import type { AccordionItemBodyProps } from './types';

	let { children = undefined, ...restProps }: AccordionItemBodyProps = $props();
	const { el, leaf, args, open } = accordionItemBody(() => restProps);
</script>

{@render (open() ? body : undefined)?.()}

{#snippet body()}
	{@render leaf(el, children, args)}
{/snippet}
