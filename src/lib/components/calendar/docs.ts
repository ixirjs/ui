const accessibilityFeatures = [
	'Day grid rendered in a semantic table/list structure',
	'Keyboard-navigable day cells via the roving-focus capability',
	'Selected and disabled days surfaced through ARIA state',
	'Month navigation controls are focusable buttons'
];

const useCases = [
	{
		title: 'Date Fields',
		description: 'A standalone month grid for picking a single date or a date range.'
	},
	{
		title: 'Booking & Schedules',
		description: 'Show availability and let users pick a check-in / check-out range.'
	},
	{
		title: 'Bounded Selection',
		description: 'Constrain picks with min/max (e.g. only allow the current month).'
	}
];

export const metadata = {
	title: 'Calendar - IXIR UI',
	description: 'Composable month-grid calendar for single-date or range selection.',
	componentTitle: 'Calendar',
	componentDescription:
		'A headless-ish calendar that owns month pivote and selection state. Compose Root + Header + Body + Day to render the grid; the bond drives navigation and selection.',
	summary: 'Composable month-grid calendar for single-date or range selection',
	category: 'Display' as const,
	componentType: 'compound' as const,
	status: 'beta' as const,
	depth: 'intermediate' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Calendar } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'basic.svelte',
		title: 'Basic Calendar',
		description: 'Single-date selection in a month grid'
	},
	{ file: 'range.svelte', title: 'Range Selection', description: 'Pick a start and end date' }
];
