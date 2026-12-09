const accessibilityFeatures = [
	'Dismissible control renders a native `<button type="button">` (keyboard + screen-reader accessible)',
	'Replace the default close button via the `closeButton` snippet for custom ARIA or focus handling',
	'Semantic container element (`div`) that accepts arbitrary HTML/ARIA attributes through atom props'
];

const useCases = [
	{
		title: 'Filter Tags',
		description: 'Dismissible labels in a filter bar where each chip removes a selected facet.'
	},
	{
		title: 'Input Chips',
		description: 'Tokens in an email or multi-value field, each removable with a close button.'
	},
	{
		title: 'Selection Pills',
		description: 'Compact selected-option summaries inside selects, comboboxes, or filters.'
	},
	{
		title: 'Metadata Badges',
		description: 'Small inline labels for categories, versions, or statuses that can be cleared.'
	}
];

export const metadata = {
	title: 'Chip - IXIR UI',
	description: 'Compact, dismissible inline label with a wired close button.',
	componentTitle: 'Chip',
	componentDescription:
		'A small inline element that renders a label with a dismissible close button. The default close button fires `onclose`, or supply a `closeButton` snippet to fully replace it.',
	summary: 'Dismissible inline label with a wired close button',
	category: 'Display' as const,
	componentType: 'simple' as const,
	status: 'beta' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Chip, ChipCloseButton } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'basic.svelte',
		title: 'Basic Chip',
		description: 'A dismissible chip with the default close button'
	},
	{
		file: 'dismissible.svelte',
		title: 'Filter Chips',
		description: 'A row of dismissible filter tags'
	}
];
