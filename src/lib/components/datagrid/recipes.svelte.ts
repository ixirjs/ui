/**
 * DataGrid's repeated parts — the row and its cells — as plain functions, the ONE definition of
 * what each does at init. `row/datagrid-row.svelte` and `cell/datagrid-cell.svelte` call them; the
 * `ixir()` Vite plugin's fusion calls the same ones from one generated component per static
 * `<DataGrid.Row>` subtree (`fuse.json`). The row, not the grid, is the fusion unit: rows sit inside
 * the consumer's `{#each}`, which fusion would otherwise have to hand back as a snippet.
 *
 * Every recipe runs during a component's init: `Kernel.element`, context and `onDestroy` need an
 * owner.
 */
import { onDestroy, untrack } from 'svelte';
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { Factory } from '$ixirjs/ui/types';
import { DataGridContext, type DataGridBond } from './bond.svelte';
import {
	getDatagridHeaderContext,
	getDatagridRowRenderContext,
	setDatagridRowContext,
	setDatagridRowRenderContext,
	type DatagridRowRenderContext
} from './context';
import { DataGridRowBond, DataGridRowContext } from './row/bond.svelte';
import { DataGridRowRecord, type IDataGridRowApi } from './row/record.svelte';

type Props = () => Record<string, unknown>;

/**
 * The row's own props, each read live through a thunk — not getters: an object literal with
 * accessors takes V8's slow define path (+0.45 µs per Card root on SSR, measured).
 */
export type DatagridRowInput<T> = {
	readonly value: () => string | undefined;
	readonly data: () => T | undefined;
	readonly rows: () => string | undefined;
	/** Read once, at init, by design. */
	readonly factory?: Factory<DataGridRowBond<T>> | undefined;
};

/**
 * Registers the row with the grid and publishes it (and the cells' render context) to descendants.
 * Returns `{ bond, el, row }`: `bond` is what each cell recipe takes — the render context, so a
 * fused cell skips the context read a shipped one makes.
 *
 * `unit.snippets` is fusion's answer to "can anything below read the row's contexts?": a fused row
 * whose every child is a fused cell has no reader, so it skips both `setContext` calls — on the
 * server each one is a context-map copy for every descendant component. Omitted (a shipped row,
 * whose children are opaque), they are published.
 */
export function datagridRow<T>(
	id: string,
	input: DatagridRowInput<T>,
	rest: Props,
	unit: { snippets: boolean } = { snippets: true }
) {
	const grid = DataGridContext.getOrThrow(
		'DataGridRow must be used within a DataGridBond context.'
	) as DataGridBond<T>;
	const headerContext = getDatagridHeaderContext();
	const isHeader = () => headerContext?.isHeader ?? false;

	// A row is a Bond only when the consumer asks for one through `factory`; by default it is a
	// plain record registered with the grid (`docs/research/datagrid-row-record-2026-08.md`).
	// `bondProps` is only ever read by `build`, so it is allocated in that branch alone — dead
	// weight on the default (record) path otherwise.
	const build = input.factory;
	const row: IDataGridRowApi<T> = build
		? (DataGridRowContext.share(
				build({
					get id() {
						return id;
					},
					get value() {
						return input.value();
					},
					get data() {
						return input.data();
					}
				}) as DataGridRowBond
			) as unknown as DataGridRowBond<T>)
		: new DataGridRowRecord<T>(grid, { seed: id, value: input.value, data: input.data, isHeader });

	let nextCellIndex = 0;
	const bond: DatagridRowRenderContext = { claimCellIndex: () => nextCellIndex++, datagrid: grid };
	if (unit.snippets) {
		setDatagridRowContext(row);
		setDatagridRowRenderContext(bond);
	}

	// `untrack`ed: registering reads the collection's version, and a tracked read here would
	// subscribe the registering effect to the signal it bumps.
	const unmount = row.isHeader ? undefined : untrack(() => row.mount());
	// `onDestroy` is not cheaper than `$effect(() => unmount)`: in Svelte 5 it is
	// `onMount(() => () => untrack(fn))`, an effect per row all the same, and on the server it runs
	// after the render (releasing the SSR registration). Kept for the untracked teardown.
	if (unmount) onDestroy(unmount);

	// The two steady-state (non-header, `rows === 'auto'`) shapes a row ever renders, cached once
	// per instance and reused — `row.elementId` is stable for the row's lifetime, so there is
	// nothing left to vary once `selected` picks one. Frozen because the seam only ever reads it.
	let cachedElementId: string | undefined;
	let selectedAttrs: Record<string, unknown> | undefined;
	let unselectedAttrs: Record<string, unknown> | undefined;
	let plainAttrs: Record<string, unknown> | undefined;

	// Gated so a toggle elsewhere in the grid (a new membership Set) re-resolves only the rows whose
	// boolean actually flips, not every row.
	const isSelected = $derived(!row.isHeader && row.isSelected);

	const el = Kernel.element(rest, {
		preset: 'datagrid.row',
		class: 'border-border datagrid-row items-center border-b bg-transparent',
		state: row,
		layer: () => grid.presets?.row,
		attrs: () => {
			const rows = input.rows() ?? 'auto';
			const header = row.isHeader;
			const selected = isSelected;
			// `aria-selected` only once the grid is selectable: one equality-gated boolean per grid.
			const selectable = !header && grid.isSelectable;
			if (!header && rows === 'auto') {
				const elementId = row.elementId;
				if (cachedElementId !== elementId) {
					cachedElementId = elementId;
					selectedAttrs = unselectedAttrs = plainAttrs = undefined;
				}
				return selected
					? (selectedAttrs ??= Object.freeze({
							id: elementId,
							role: 'row',
							class:
								'hover:bg-foreground/2 active:bg-foreground/4 transition-colors duration-100 bg-primary/2 hover:bg-primary/4 active:bg-primary/6',
							'aria-selected': true,
							'data-selected': ''
						}))
					: !selectable
						? (plainAttrs ??= Object.freeze({
								id: elementId,
								role: 'row',
								class: 'hover:bg-foreground/2 active:bg-foreground/4 transition-colors duration-100'
							}))
						: (unselectedAttrs ??= Object.freeze({
								id: elementId,
								role: 'row',
								class:
									'hover:bg-foreground/2 active:bg-foreground/4 transition-colors duration-100',
								'aria-selected': false
							}));
			}
			const attrs: Record<string, unknown> = {
				id: row.elementId,
				role: 'row',
				class: header
					? 'header-tr'
					: selected
						? 'hover:bg-foreground/2 active:bg-foreground/4 transition-colors duration-100 bg-primary/2 hover:bg-primary/4 active:bg-primary/6'
						: 'hover:bg-foreground/2 active:bg-foreground/4 transition-colors duration-100'
			};
			if (header) attrs['data-header'] = 'true';
			else if (selectable) {
				attrs['aria-selected'] = selected;
				if (selected) attrs['data-selected'] = '';
			}
			if (rows !== 'auto') attrs.style = `--rows:${rows}`;
			return attrs;
		}
	});
	return { bond, el, row };
}

// No `tabindex` but on the grid's one roving tab stop: the root gives a cell one just in time
// (keypress, click, focus). A key that is absent, not `undefined`, so a re-run never strips it.
const CELL_ATTRS = { role: 'gridcell' };
const ACTIVE_CELL_ATTRS = { role: 'gridcell', tabindex: 0 };
const HIDDEN_CELL_ATTRS = { role: 'gridcell', hidden: true };

/**
 * The cell IS its `<div>` (`PlainPartProps`): no `as`, no `base`, no motion, and no dispatch — a
 * hidden column's cell carries `hidden` instead of rendering nothing, which is what lets the part
 * be a literal tag with no block, branch or anchor of its own (perf-vs-shadcn-2026-08.md §19).
 * `rowRender` is the row's render context: a fused row hands it over, a shipped cell reads it.
 */
export function datagridCell<T>(
	rest: Props,
	rowRender: DatagridRowRenderContext | undefined = getDatagridRowRenderContext()
) {
	// The row already resolved the grid and hands out cell ordinals for column association.
	const bond = rowRender?.datagrid as DataGridBond<T> | undefined;
	const initialIndex = rowRender?.claimCellIndex();
	const isHidden = () =>
		!!bond && initialIndex !== undefined && (bond.columnAt(initialIndex)?.props.hidden ?? false);
	// Init-only: a non-zero ticket when this cell is the initial tab stop (no header claimed it).
	// Every later cell stops at the plain `isStopClaimed` read.
	const ticket = bond && !bond.isStopClaimed && !isHidden() ? bond.claimStop() : 0;
	return Kernel.element(rest, {
		preset: 'datagrid.cell',
		class: 'border-border flex h-full items-center py-2 text-left',
		state: bond,
		layer: () => bond?.presets?.cell,
		attrs: () =>
			isHidden()
				? HIDDEN_CELL_ATTRS
				: ticket !== 0 && bond!.isStop(ticket)
					? ACTIVE_CELL_ATTRS
					: CELL_ATTRS
	});
}
