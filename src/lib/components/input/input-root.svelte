<script lang="ts">
	import { untrack } from 'svelte';
	import { inputRoot } from './recipes.svelte';
	import { InputBond } from './bond.svelte';
	import type { InputRootProps } from './types';

	const ID = $props.id();

	let {
		class: klass = '',
		value,
		checked = undefined,
		files = [],
		preset = undefined,
		as = undefined,
		base = undefined,
		initial = undefined,
		enter = undefined,
		exit = undefined,
		animate = undefined,
		children = undefined,
		factory = undefined,
		presets = undefined,
		...restProps
	}: InputRootProps = $props();

	// `factory` is read once, at init, by design.
	const { bond, el, leaf, args } = inputRoot(
		ID,
		{
			value: () => value,
			checked: () => checked,
			files: () => files,
			presets: () => presets,
			as: () => as,
			base: () => base,
			initial: () => initial,
			enter: () => enter,
			exit: () => exit,
			animate: () => animate,
			factory: untrack(() => factory),
			write: {
				value: (v) => (value = v as typeof value),
				checked: (v) => (checked = v),
				files: (v) => (files = v)
			}
		},
		() => ({ ...restProps, class: klass, preset })
	);
	export const getBond = (): InputBond => bond;
</script>

{@render leaf(el, children, args)}
