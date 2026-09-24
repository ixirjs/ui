<script lang="ts">
	import { DataGrid, type DatagridPresets } from '$ixirjs/ui/components/datagrid';

	let {
		rows = [],
		loading = false,
		checkbox = false,
		input = false,
		selectable = undefined,
		dir = undefined,
		header = true,
		presets = undefined,
		hideStatus = false,
		bindValues = false,
		trailing = false
	}: {
		rows?: string[];
		loading?: boolean;
		checkbox?: boolean;
		/** A lone text input in each row's second cell. */
		input?: boolean;
		selectable?: boolean;
		dir?: 'ltr' | 'rtl';
		header?: boolean;
		presets?: DatagridPresets;
		hideStatus?: boolean;
		/** `bind:values` alone, no `selectable`, no `onvalueschange`. */
		bindValues?: boolean;
		/** Focusable buttons before and after the grid. */
		trailing?: boolean;
	} = $props();

	let values = $state<string[]>([]);
</script>

{@render (trailing ? button : undefined)?.('before')}
{@render (bindValues ? bound : plain)()}
{@render (trailing ? button : undefined)?.('after')}

{#snippet plain()}
	<DataGrid.Root {loading} {selectable} {dir} {presets}>
		{@render content()}
	</DataGrid.Root>
{/snippet}

{#snippet bound()}
	<DataGrid.Root bind:values {loading} {dir} {presets}>
		{@render content()}
	</DataGrid.Root>
	<output data-testid="values">{values.join(',')}</output>
{/snippet}

{#snippet content()}
	{@render (header ? head : undefined)?.()}
	<DataGrid.Body>
		{#each rows as row (row)}
			<DataGrid.Row value={row}>
				<DataGrid.Cell>
					{@render (checkbox ? select : undefined)?.()}
					{row}
				</DataGrid.Cell>
				<DataGrid.Cell>{@render (input ? field : ok)(row)}</DataGrid.Cell>
			</DataGrid.Row>
		{/each}
		{#snippet empty()}Nothing here{/snippet}
	</DataGrid.Body>
	<DataGrid.Footer>Total</DataGrid.Footer>
{/snippet}

{#snippet head()}
	<DataGrid.Header>
		<DataGrid.Row>
			<DataGrid.Column id="name" sortable>Name</DataGrid.Column>
			<DataGrid.Column id="status" hidden={hideStatus}>Status</DataGrid.Column>
		</DataGrid.Row>
	</DataGrid.Header>
{/snippet}

{#snippet select()}
	<DataGrid.Checkbox />
{/snippet}

{#snippet ok(_row: string)}ok{/snippet}

{#snippet field(row: string)}
	<input aria-label="Note {row}" value="note" />
{/snippet}

{#snippet button(name: string)}
	<button data-testid={name}>{name}</button>
{/snippet}
