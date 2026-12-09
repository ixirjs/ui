<script lang="ts">
	import { untrack } from 'svelte';
	import { collapsibleRoot } from './recipes.svelte';
	import type { CollapsibleRootProps } from './types';

	const ID = $props.id();

	let {
		open = $bindable(false),
		value = undefined,
		data = undefined,
		disabled = false,
		presets = undefined,
		factory = undefined,
		onopenchange = undefined,
		children = undefined,
		...restProps
	}: CollapsibleRootProps = $props();

	// `factory` is read once, at init, by design.
	const { bond, el } = collapsibleRoot(
		ID,
		{
			open: () => open,
			value: () => value,
			data: () => data,
			disabled: () => disabled,
			presets: () => presets,
			onopenchange: () => onopenchange,
			factory: untrack(() => factory),
			setOpen: (next) => (open = next)
		},
		() => restProps
	);
	export const getBond = () => bond;
</script>

<div {...el.attrs}>{@render children?.({ collapsible: bond })}</div>
