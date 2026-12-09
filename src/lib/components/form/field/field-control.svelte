<script lang="ts">
	import { fieldControl } from './recipes.svelte';
	import type { FieldControlProps } from '$ixirjs/ui/components/form/types';

	let {
		as = undefined,
		base = undefined,
		value = $bindable(),
		checked = $bindable(false),
		number = $bindable<number | undefined>(),
		date = $bindable<Date | null>(null),
		files = $bindable<File[] | null>(),
		children = undefined,
		oninput = undefined,
		onchange = undefined,
		onblur = undefined,
		onvaluechange = undefined,
		onnumberchange = undefined,
		onfileschange = undefined,
		ondatechange = undefined,
		oncheckedchange = undefined,
		...restProps
	}: FieldControlProps = $props();

	// The part's own props stay out of `restProps`, so the Kernel receives the proxy as it is.
	const { el, leaf, args } = fieldControl(
		() => restProps,
		undefined,
		{
			value: [() => value, (next) => (value = next)],
			checked: [() => checked, (next) => (checked = next)],
			number: [() => number, (next) => (number = next)],
			date: [() => date, (next) => (date = next)],
			files: [() => files, (next) => (files = next)]
		},
		// A plain literal per read (events and `as`/`base`), not an accessor literal: V8's slow path.
		() => ({
			as,
			base,
			oninput,
			onchange,
			onblur,
			onvaluechange,
			onnumberchange,
			onfileschange,
			ondatechange,
			oncheckedchange
		})
	);
</script>

{@render leaf(el, children, args)}
