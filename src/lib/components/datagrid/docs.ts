const accessibilityFeatures = [
	'CSS subgrid layout keeps columns pixel-perfectly aligned across header and body rows',
	'Row selection state tracked via bond — no DOM scanning required',
	'hidden prop on Column automatically hides corresponding Cell cells by DOM index',
	'Sort direction exposed as bindable prop for controlled external state management',
	'header prop on Row prevents row from being registered in the selection map'
];

const useCases = [
	{
		title: 'Admin Data Tables',
		description:
			'Display and manage records (users, orders, products) in admin dashboards with sortable columns and row selection.'
	},
	{
		title: 'Reporting and Analytics',
		description:
			'Present structured data with sortable columns and column visibility controls for business reports and analytics views.'
	},
	{
		title: 'Selectable Row Lists',
		description:
			'Allow users to select one or multiple rows with checkboxes for bulk operations like deletion, export, or status updates.'
	},
	{
		title: 'Inventory Management',
		description:
			'Manage product or asset inventories with rich row data, custom cell rendering via base prop, and action buttons per row.'
	},
	{
		title: 'Log Viewers',
		description:
			'Display time-series or event logs in a structured grid with sortable timestamps and filterable columns.'
	},
	{
		title: 'Comparison Tables',
		description:
			'Show feature comparisons or side-by-side data with fixed header rows and responsive column visibility via hidden prop.'
	},
	{
		title: 'Cross-Row Side Rails',
		description:
			'Create side columns that span all data rows (alphabet index, timeline, status rail) by combining row-span-full containers with subgrid-aligned row content.'
	}
];

export const metadata = {
	title: 'DataGrid - IXIR UI',
	description:
		'Flexible CSS subgrid-based data grid for displaying tabular data with sorting, selection, and custom cell rendering.',
	componentTitle: 'DataGrid',
	componentDescription:
		'Grid component for structured data with sortable columns, row selection, custom cell rendering, and responsive columns.',
	summary: 'Sortable, filterable data table with column configuration',
	category: 'Display' as const,
	componentType: 'compound' as const,
	status: 'beta' as const,
	depth: 'intermediate' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { DataGrid } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'basic.svelte',
		title: 'Basic DataGrid',
		description: 'Simple data grid with header and rows'
	},
	{
		file: 'selectable.svelte',
		title: 'Selectable Rows',
		description: 'DataGrid with row selection via checkboxes'
	},
	{
		file: 'sortable.svelte',
		title: 'Sortable Columns',
		description: 'Sort from a click or Enter/Space; the grid holds one sort and projects aria-sort'
	},
	{
		file: 'paginated.svelte',
		title: 'Paginated',
		description: 'Compose the standalone Pagination family into the grid footer'
	},
	{
		file: 'row-spanning-column.svelte',
		title: 'Row-Spanning Side Column',
		description:
			'Create a vertical side rail that spans all body rows while preserving subgrid alignment'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'DataGrid.Root':
		'Root grid container. Owns the DataGridBond context, manages column template (auto-computed from Column widths) and selection state via bind:values.',
	'DataGrid.Header':
		'Header section. Sets the header context — all Row rows inside are treated as header rows and excluded from selection.',
	'DataGrid.Body': 'Body section. Contains the data rows rendered with DataGrid.Row.',
	'DataGrid.Footer':
		'Optional footer section. Useful for summary rows, pagination controls, or totals.',
	'DataGrid.Row':
		'Row element using CSS subgrid (grid-column: 1 / -1). Mounts into the selection map unless header=true. Accepts a value prop for selection tracking and a data prop for typed row context.',
	'DataGrid.Column':
		'Column header cell. Defines column width for auto template computation, supports sortable for click-to-sort with bindable direction, and hidden to exclude the column from the layout.',
	'DataGrid.Cell':
		'Data cell. Finds its matching Column by DOM index for visibility. Accepts a base prop to render a component (e.g. a dropdown) instead of a plain div.',
	'DataGrid.Checkbox':
		'Selection checkbox. In header rows: select-all / deselect-all. In body rows: toggles that row. State is automatically derived from the datagrid bond — no manual wiring needed.'
};
