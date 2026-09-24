<script lang="ts" module>
	// No `tabindex` but on the grid's one roving tab stop: the root gives a cell one just in time
	// (keypress, click, focus). A key that is absent, not `undefined`, so a re-run never strips it.
	const CELL_ATTRS = { role: 'gridcell' };
	const ACTIVE_CELL_ATTRS = { role: 'gridcell', tabindex: 0 };
	const HIDDEN_CELL_ATTRS = { role: 'gridcell', hidden: true };
</script>

<script lang="ts" generics="T = unknown">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { DataGridBond } from '$ixirjs/ui/components/datagrid/bond.svelte';
	import { getDatagridRowRenderContext } from '$ixirjs/ui/components/datagrid/context';
	import type { DatagridCellProps } from '$ixirjs/ui/components/datagrid/types';

	// The row already resolved the grid and hands out cell ordinals for column association.
	const rowRender = getDatagridRowRenderContext();
	const bond = rowRender?.datagrid as DataGridBond<T> | undefined;
	const initialIndex = rowRender?.claimCellIndex();
	const isHidden = () =>
		!!bond && initialIndex !== undefined && (bond.columnAt(initialIndex)?.props.hidden ?? false);
	// Init-only: a non-zero ticket when this cell is the initial tab stop (no header claimed it).
	// Every later cell stops at the plain `isStopClaimed` read.
	const ticket = bond && !bond.isStopClaimed && !isHidden() ? bond.claimStop() : 0;

	const props: DatagridCellProps<T> = $props();

	// The cell IS its `<div>` (`PlainPartProps`): no `as`, no `base`, no motion, and no dispatch —
	// a hidden column's cell carries `hidden` instead of rendering nothing, which is what lets the
	// part be a literal tag with no block, branch or anchor of its own
	// (perf-vs-shadcn-2026-08.md §19).
	const el = Kernel.element(() => props, {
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
</script>

<div {...el.attrs}>{@render props.children?.({ datagrid: bond })}</div>
