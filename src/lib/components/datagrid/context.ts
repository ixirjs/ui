import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
// Type-only: erased at compile time, so this adds no runtime edge back to the bond module.
import type { DataGridBond } from './bond.svelte';
import type { IDataGridRowApi } from './row/record.svelte';

// Header context: set by DataGrid.Header, read by row bonds. Read `isHeader` by value (not context presence) so header-ness stays reactive.

export type DatagridHeaderContext = {
	readonly isHeader: boolean;
};

/**
 * Initial render-order fallback for cell→column association.
 *
 * The DOM position remains authoritative once a cell mounts. During SSR there is no element to
 * inspect, so each row assigns its cells an initialization ordinal. This keeps hidden-column
 * projection deterministic without making column ids a required public prop.
 */
export type DatagridRowRenderContext = {
	claimCellIndex(): number;
	/**
	 * The grid Bond the row already resolved.
	 *
	 * Every cell needs it to read its column, and every cell already reads this context for its
	 * index — so resolving the grid separately walked the context chain a second time per cell,
	 * seven times per row on the reference grid, to arrive at the object the row was holding. The
	 * row is the one place that lookup belongs.
	 */
	readonly datagrid: DataGridBond | undefined;
};

/** Set by DataGrid.Header, read by row bonds. */
export const DatagridHeaderContext = Kernel.context<DatagridHeaderContext>('datagrid/header');

export const DatagridRowRenderContext =
	Kernel.context<DatagridRowRenderContext>('datagrid/row-render');

/**
 * The row a descendant is inside, as an INTERFACE rather than as a Bond.
 *
 * A row is a Bond only when the consumer passes `factory`; by default it is a plain record. Both
 * publish here, so `DataGrid.Checkbox` reads one shape and neither path is special-cased. A
 * checkbox rendered on its own (as `datagrid-callback.svelte.spec.ts` does) seeds it by `.key`.
 */
export const DatagridRowContext = Kernel.context<IDataGridRowApi<unknown>>('datagrid/row');
