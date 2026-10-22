<script lang="ts">
	import { untrack } from 'svelte';
	import { treeRoot } from './recipes.svelte';
	import { TreeBond } from './bond.svelte';
	import type { TreeRootProps } from './types';

	const ID = $props.id();

	let {
		open = $bindable(false),
		disabled = false,
		presets = undefined,
		children = undefined,
		factory = undefined,
		onopenchange = undefined,
		...restProps
	}: TreeRootProps = $props();

	// `factory` is read once, at init, by design.
	const { bond, el } = treeRoot(
		ID,
		{
			open: () => open,
			disabled: () => disabled,
			presets: () => presets,
			onopenchange: () => onopenchange,
			factory: untrack(() => factory),
			setOpen: (next) => (open = next)
		},
		() => restProps
	);
	export const getBond = (): TreeBond => bond;
</script>

<div {...el.attrs}>{@render children?.({ tree: bond })}</div>
