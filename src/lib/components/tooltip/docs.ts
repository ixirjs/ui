const accessibilityFeatures = [
	'Uses aria-describedby for association',
	'Not shown on keyboard focus by default',
	'Non-essential information only',
	'Clear on mouse leave',
	'Screen reader compatible'
];

const useCases = [
	{
		title: 'Icon Explanations',
		description:
			'Provide text descriptions for icon-only buttons or controls to improve usability and accessibility.'
	},
	{
		title: 'Truncated Text',
		description:
			'Show full text content when hovering over truncated or ellipsized text in tables or lists.'
	},
	{
		title: 'Supplementary Information',
		description:
			'Display additional context, shortcuts, or help text without cluttering the main interface.'
	},
	{
		title: 'Status Indicators',
		description:
			'Explain the meaning of status badges, colored dots, or visual indicators on hover.'
	},
	{
		title: 'Disabled Elements',
		description:
			'Communicate why an element is disabled or what conditions must be met to enable it.'
	},
	{
		title: 'Data Previews',
		description:
			'Show quick previews of data, timestamps, or metadata without requiring navigation or clicks.'
	}
];

export const metadata = {
	title: 'Tooltip - IXIR UI',
	description: 'Display contextual information on hover or focus.',
	componentTitle: 'Tooltip',
	componentDescription:
		'Floating label providing additional context when hovering or focusing on an element.',
	summary: 'Contextual help text shown on hover or focus',
	category: 'Overlay' as const,
	componentType: 'compound' as const,
	status: 'beta' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Tooltip } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{ file: 'basic.svelte', title: 'Basic Tooltip', description: 'Simple tooltip shown on hover.' },
	{
		file: 'placement.svelte',
		title: 'Tooltip Placement',
		description: 'Tooltips positioned on different sides.'
	},
	{
		file: 'tail.svelte',
		title: 'Tooltip with Tail',
		description: 'Tooltip with a directional tail pointing at the trigger.'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Tooltip.Root':
		'Container component that manages tooltip state, positioning, and visibility logic.',
	'Tooltip.Trigger': 'Element that triggers the tooltip display on hover or focus events.',
	'Tooltip.Content':
		'Floating panel containing the tooltip text or content, positioned relative to the trigger.'
};
