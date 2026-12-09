<script lang="ts">
	import { untrack } from 'svelte';
	import { toastRoot } from './recipes.svelte';
	import type { ToastRootProps } from './types';

	const ID = $props.id();

	let {
		open = $bindable(true),
		as = undefined,
		base = undefined,
		disabled = false,
		duration = 0,
		dismissible = true,
		politeness = 'polite',
		presets = undefined,
		labels = undefined,
		onpausechange = undefined,
		factory = undefined,
		children = undefined,
		onopenchange = undefined,
		...restProps
	}: ToastRootProps = $props();

	// `factory` is read once, at init, by design.
	const { bond, el, leaf, args } = toastRoot(
		ID,
		{
			open: () => open,
			as: () => as,
			base: () => base,
			disabled: () => disabled,
			duration: () => duration,
			dismissible: () => dismissible,
			politeness: () => politeness,
			presets: () => presets,
			labels: () => labels,
			onpausechange: () => onpausechange,
			onopenchange: () => onopenchange,
			factory: untrack(() => factory),
			write: (next) => (open = next)
		},
		() => restProps
	);
	export const getBond = () => bond;
</script>

{@render leaf(el, children, args)}
