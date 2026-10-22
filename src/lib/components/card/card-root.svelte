<script lang="ts">
	import { untrack } from 'svelte';
	import { CardBond } from './bond.svelte';
	import { cardRoot } from './recipes';
	import type { CardRootProps } from './types';
	import './card.css';

	const ID = $props.id();
	let {
		disabled = false,
		clickable = undefined,
		factory = undefined,
		children = undefined,
		onclick = undefined,
		onkeydown = undefined,
		...restProps
	}: CardRootProps = $props();

	const { bond: card, el } = cardRoot(
		ID,
		{
			disabled: () => disabled,
			clickable: () => clickable,
			onclick: () => onclick,
			onkeydown: () => onkeydown,
			// `factory` is read once, at init, by design.
			factory: untrack(() => factory)
		},
		() => restProps
	);
	export const getBond = (): CardBond => card;
</script>

<div {...el.attrs}>{@render children?.({ card })}</div>
