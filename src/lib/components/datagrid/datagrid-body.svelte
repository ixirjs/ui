<script lang="ts" module>
	const ROWGROUP = { role: 'rowgroup' };
</script>

<script
	lang="ts"
	generics="T = unknown, E extends HtmlElementTagName = 'div', B extends Base = Base"
>
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { Base, BasePropsOf, HtmlElementTagName } from '$ixirjs/ui/authoring';
	import { DataGridContext, type DataGridBond } from './bond.svelte';

	import type { DatagridBodyProps, DatagridSnippetProps } from './types';

	let {
		as = undefined,
		base = undefined,
		children = undefined,
		empty = undefined,
		...restProps
	}: DatagridBodyProps<T, E, B> & BasePropsOf<B> = $props();

	const bond = DataGridContext.getOrThrow(
		'DataGrid.Body must be used within DataGrid.Root.'
	) as DataGridBond<T>;

	const rowgroup = () => ROWGROUP;
	const el = Kernel.element(() => restProps, {
		preset: 'datagrid.body',
		class: 'border-border contents',
		state: bond,
		as: () => as,
		base: () => base,
		layer: () => bond.props.presets?.body,
		attrs: rowgroup
	});
	const leaf = Kernel.render(el);
</script>

{@render leaf(el, empty ? withEmpty : children, { datagrid: bond })}

<!-- Only a body given `empty` reads the row count: one reader per grid, never one per row. -->
{#snippet withEmpty(args: DatagridSnippetProps<T>)}
	{@render children?.(args)}
	{@render (bond.rows.size === 0 ? emptyRow : undefined)?.()}
{/snippet}

<!-- The body is `display: contents`, so the cell is a root grid item spanning every column. -->
{#snippet emptyRow()}
	<div role="row" style="display: contents">
		<div role="gridcell" style="grid-column: 1 / -1">{@render empty?.()}</div>
	</div>
{/snippet}
