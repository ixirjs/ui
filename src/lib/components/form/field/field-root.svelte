<script lang="ts">
	import { untrack } from 'svelte';
	import { fieldRoot } from './recipes.svelte';
	import type { FieldRootProps } from '$ixirjs/ui/components/form/types';

	const ID = $props.id();

	let {
		value = $bindable(),
		as = undefined,
		base = undefined,
		name = undefined,
		disabled = false,
		readonly = false,
		required = false,
		schema = undefined,
		mode = undefined,
		extend = {},
		factory = undefined,
		presets = undefined,
		children = undefined,
		...restProps
	}: FieldRootProps = $props();

	// `factory` is read once, at init, by design.
	const { bond, el, leaf, args } = fieldRoot(
		ID,
		{
			value: () => value,
			as: () => as,
			base: () => base,
			name: () => name,
			disabled: () => disabled,
			readonly: () => readonly,
			required: () => required,
			schema: () => schema,
			mode: () => mode,
			extend: () => extend,
			presets: () => presets,
			factory: untrack(() => factory),
			write: { value: (next) => (value = next), name: (next) => (name = next) }
		},
		() => restProps
	);
	export const getBond = () => bond;
</script>

{@render leaf(el, children, args)}
