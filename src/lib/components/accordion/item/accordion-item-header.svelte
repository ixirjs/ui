<script lang="ts">
	import { accordionItemHeader, itemBond } from './recipes.svelte';
	import type { AccordionItemHeaderProps } from './types';

	let { children = undefined, ...restProps }: AccordionItemHeaderProps = $props();
	const bond = itemBond('Header');
	const el = accordionItemHeader(() => restProps, bond);
</script>

<button {...el.attrs}>{@render children?.({ accordionItem: bond })}</button>
