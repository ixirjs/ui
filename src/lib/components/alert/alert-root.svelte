<script lang="ts">
	import { untrack } from 'svelte';
	import { alertRoot } from './recipes.svelte';
	import type { AlertRootProps } from './types';
	import './alert.css';

	const ID = $props.id();

	let {
		as = undefined,
		base = undefined,
		disabled = false,
		extend = {},
		factory = undefined,
		open = $bindable(true),
		onopenchange = undefined,
		presets = undefined,
		labels = undefined,
		children = undefined,
		...restProps
	}: AlertRootProps = $props();

	// `factory` is read once, at init, by design.
	const {
		bond: alert,
		el,
		leaf,
		args,
		open: isOpen
	} = alertRoot(
		ID,
		{
			open: () => open,
			disabled: () => disabled,
			extend: () => extend,
			presets: () => presets,
			labels: () => labels,
			onopenchange: () => onopenchange,
			as: () => as,
			base: () => base,
			factory: untrack(() => factory),
			setOpen: (next) => (open = next)
		},
		() => restProps
	);
	export const getBond = () => alert;
</script>

{@render (isOpen() ? leaf : undefined)?.(el, children, args)}
