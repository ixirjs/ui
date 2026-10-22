<script lang="ts" generics="T = unknown">
	import { untrack } from 'svelte';
	import type { LeafAttrs } from '$ixirjs/ui/authoring';
	import { datagridRow } from '$ixirjs/ui/components/datagrid/recipes.svelte';
	import type { DatagridRowProps } from '$ixirjs/ui/components/datagrid/types';
	import './datagrid-row.css';

	const ID = $props.id();

	let {
		value,
		rows = 'auto',
		data = undefined,
		factory = undefined,
		children = undefined,
		...restProps
	}: DatagridRowProps<T> = $props();

	const { el, row } = datagridRow<T>(
		ID,
		{
			value: () => value,
			data: () => data,
			rows: () => rows,
			// `factory` is read once, at init, by design.
			factory: untrack(() => factory)
		},
		() => restProps
	);
</script>

<div {...el.attrs as LeafAttrs}>{@render children?.({ row })}</div>
