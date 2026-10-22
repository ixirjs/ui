<script lang="ts" generics="T = unknown">
	import type { DataGridBond } from '$ixirjs/ui/components/datagrid/bond.svelte';
	import { getDatagridRowRenderContext } from '$ixirjs/ui/components/datagrid/context';
	import { datagridCell } from '$ixirjs/ui/components/datagrid/recipes.svelte';
	import type { DatagridCellProps } from '$ixirjs/ui/components/datagrid/types';

	// The row already resolved the grid and hands out cell ordinals for column association.
	const rowRender = getDatagridRowRenderContext();
	const props: DatagridCellProps<T> = $props();
	const el = datagridCell<T>(() => props, rowRender);
</script>

<div {...el.attrs}>
	{@render props.children?.({ datagrid: rowRender?.datagrid as DataGridBond<T> | undefined })}
</div>
