<script lang="ts">
	import { untrack } from 'svelte';
	import { accordionItemRoot } from './recipes.svelte';
	import { AccordionItemBond } from './bond.svelte';
	import type { AccordionItemRootProps } from './types';

	const ID = $props.id();

	let {
		value,
		as = undefined,
		base = undefined,
		data = undefined,
		disabled = false,
		factory = undefined,
		children = undefined,
		presets = undefined,
		...restProps
	}: AccordionItemRootProps = $props();

	// `factory` is read once, at init, by design.
	const { bond, el, leaf, args } = accordionItemRoot(
		ID,
		{
			value: () => value,
			data: () => data,
			disabled: () => disabled,
			presets: () => presets,
			as: () => as,
			base: () => base,
			factory: untrack(() => factory)
		},
		() => restProps
	);
	export const getBond = (): AccordionItemBond => bond;
</script>

{@render leaf(el, children, args)}
