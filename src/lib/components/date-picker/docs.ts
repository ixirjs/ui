const accessibilityFeatures = [
	'Trigger is a focusable button (rendered through the `base` component, e.g. `Button`)',
	'Calendar popover supports keyboard navigation and dismiss (escape / outside press)',
	'Selected date is reflected in the trigger label for screen-reader users'
];

const useCases = [
	{
		title: 'Date Fields',
		description:
			'A single-date picker for forms: birth date, appointment, or scheduled publish time.'
	},
	{
		title: 'Date Ranges',
		description: 'Pick a start/end range for reports, bookings, or analytics filters.'
	},
	{
		title: 'Bounded Selection',
		description: 'Constrain picks with `min`/`max` (e.g. only allow the next 30 days).'
	}
];

export const metadata = {
	title: 'DatePicker - IXIR UI',
	description: 'Popover calendar wired to a trigger for single or range date selection.',
	componentTitle: 'DatePicker',
	componentDescription:
		'A composed overlay that anchors a Calendar to a trigger. Supports single-date and range selection, min/max bounds, and configurable placement.',
	summary: 'Popover calendar wired to a trigger for single or range date selection',
	category: 'Form' as const,
	componentType: 'compound' as const,
	status: 'beta' as const,
	depth: 'intermediate' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { DatePicker } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'basic.svelte',
		title: 'Basic DatePicker',
		description: 'Single-date selection bound to a trigger'
	},
	{ file: 'range.svelte', title: 'Range Selection', description: 'Pick a start and end date' }
];
