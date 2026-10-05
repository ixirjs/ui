<script lang="ts" module>
	// One warning per grid, not one per row.
	const warned = new WeakSet<object>();
	// The class list every checkbox without a consumer class shares — one array, not one per row.
	const DEFAULT_CLASSES = ['datagrid-cell-checkbox', '$preset'];
</script>

<script lang="ts">
	import { DEV } from 'esm-env';
	import { untrack } from 'svelte';
	import { Checkbox } from '$ixirjs/ui/components/checkbox';
	import { DataGridContext } from './bond.svelte';
	import { getDatagridRowContext } from './context';
	import type { DatagridCheckboxProps } from './types';

	// The row as an INTERFACE, not as a Bond: a row is only a Bond when the consumer passes
	// `factory`, and by default it is a plain record. Both publish this context, so everything this
	// component reads about the row works on either path.
	const datagridRow = getDatagridRowContext();
	// Separately, the row's Bond IF there is one — handed to `<Checkbox bond={…}>` purely so a
	// function-form preset entry is still invoked as `entry({ bond })` with the value it always had.
	// A record row has no Bond to hand it, and passing the grid's instead would silently change what
	// such an entry resolves.
	// The row Bond already holds the grid it resolved; fall back to context only when this checkbox
	// is rendered outside a row, where there is no row Bond to ask.
	const datagridBond = datagridRow?.datagrid ?? DataGridContext.get();

	// A checkbox selects rows, yet a grid that resolves not selectable writes no `aria-selected`
	// until the first selection: pass `selectable`, `bind:values` or `onvalueschange`.
	if (
		DEV &&
		datagridBond &&
		!warned.has(datagridBond) &&
		'isSelectable' in datagridBond &&
		!untrack(() => datagridBond.isSelectable)
	) {
		warned.add(datagridBond);
		console.warn(
			'[ixir] <DataGrid.Checkbox> is inside a grid that is not selectable, so its rows carry no ' +
				'aria-selected until something is selected. Pass `selectable`, `bind:values` or ' +
				'`onvalueschange` to <DataGrid.Root>.'
		);
	}

	let {
		class: klass = '',
		preset = undefined,
		value = undefined,
		checked = $bindable(false),
		onclick = undefined,
		oninput = undefined,
		onchange = undefined,
		...restProps
	}: DatagridCheckboxProps = $props();

	const isHeader = $derived(datagridRow?.isHeader ?? false);
	const rowId = $derived(datagridRow?.id);
	const isRowSelected = $derived(datagridRow?.isSelected ?? false);

	// Header-only reads, as plain functions: only the header snippet and its handler call them, so a
	// body row allocates nothing for them.
	function isAllSelected() {
		const rowCount = datagridBond?.rows.size ?? 0;
		return rowCount > 0 && (datagridBond?.selectedRows.length ?? 0) === rowCount;
	}
	function isHeaderIndeterminate() {
		const selectedCount = datagridBond?.selectedRows.length ?? 0;
		return selectedCount > 0 && selectedCount < (datagridBond?.rows.size ?? 0);
	}

	// The `$preset` sentinel is load-bearing: `preset` reroutes the Checkbox to `datagrid.checkbox`,
	// which the Kernel resolves on its generic path anyway, and the sentinel places that preset
	// between the checkbox's own classes and the consumer's (pinned by `kernel/resolve/classes.spec`).
	// `value`/`onclick` are passed explicitly rather than spread in conditionally: `undefined` is the
	// Checkbox's own default for both, and a spread allocates an object per row per render.
	const classNames = $derived(
		klass ? ['datagrid-cell-checkbox', '$preset', klass] : DEFAULT_CLASSES
	);

	function handleCallbacks(ev: Event, checked: boolean) {
		const onInput = oninput as ((event: Event, options: { checked: boolean }) => void) | undefined;
		const onChange = onchange as
			| ((event: Event, options: { checked: boolean }) => void)
			| undefined;
		onInput?.(ev, { checked });
		onChange?.(ev, { checked });
	}

	function handleHeaderChange(ev: Event | undefined = undefined) {
		const checked = !isAllSelected();
		// Fresh event for the cancellation protocol: the incoming `ev` belongs to the Checkbox's
		// native input, so it would reflect the checkbox's internals, not the consumer's intent.
		const currentEvent = new Event(ev?.type ?? 'input');
		handleCallbacks(currentEvent, checked);
		if (currentEvent.defaultPrevented) return;

		const allIds = [...(datagridBond?.rows.keys ?? [])];

		const context = ev ? { event: ev } : undefined;
		if (checked === true) {
			datagridBond?.select(allIds, context);
		} else {
			datagridBond?.unselect(allIds, context);
		}
	}

	function handleRowChange(ev: Event | undefined = undefined) {
		const checked = !isRowSelected;
		// Fresh event — see `handleHeaderChange`.
		const currentEvent = new Event(ev?.type ?? 'input');
		handleCallbacks(currentEvent, checked);
		if (currentEvent.defaultPrevented || !rowId) return;

		const context = ev ? { event: ev } : undefined;
		if (checked) {
			datagridRow?.select(context);
		} else {
			datagridRow?.unselect(context);
		}
	}
</script>

{@render (isHeader ? headerCheckbox : rowCheckbox)()}

{#snippet headerCheckbox()}
	<Checkbox
		value={value as string}
		onclick={onclick as (event: MouseEvent) => void}
		class={classNames}
		checked={isAllSelected()}
		indeterminate={isHeaderIndeterminate()}
		oninput={handleHeaderChange}
		preset={preset ?? 'datagrid.checkbox'}
		{...restProps}
	/>
{/snippet}

{#snippet rowCheckbox()}
	<Checkbox
		value={value as string}
		onclick={onclick as (event: MouseEvent) => void}
		class={classNames}
		checked={isRowSelected}
		oninput={handleRowChange}
		preset={preset ?? 'datagrid.checkbox'}
		{...restProps}
	/>
{/snippet}
