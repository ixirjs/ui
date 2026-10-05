<script lang="ts">
	// One selectable grid, n rows, a checkbox per row — the selection-toggle axis.
	import { DataGrid } from '$ixirjs/ui/components/datagrid';

	let { n = 100 }: { n?: number } = $props();
</script>

<DataGrid.Root selectable>
	<DataGrid.Body>
		{#each { length: n } as _, i (i)}
			<DataGrid.Row value={String(i)}>
				<DataGrid.Cell><DataGrid.Checkbox /></DataGrid.Cell>
				<DataGrid.Cell>Name {i}</DataGrid.Cell>
			</DataGrid.Row>
		{/each}
	</DataGrid.Body>
</DataGrid.Root>
