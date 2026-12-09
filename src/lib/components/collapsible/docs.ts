const accessibilityFeatures = [
	'ARIA attributes (aria-expanded, aria-controls)',
	'Keyboard accessible trigger',
	'Proper semantic structure',
	'Screen reader support',
	'Focus management'
];

const useCases = [
	{
		title: 'FAQ Items',
		description:
			'Individual FAQ questions that can be expanded to reveal answers without affecting other questions.'
	},
	{
		title: 'Progressive Disclosure',
		description:
			'Show basic information by default with option to reveal advanced details or settings when needed.'
	},
	{
		title: 'Compact List Items',
		description:
			'Display list items with summary view that can expand to show full details without navigation.'
	},
	{
		title: 'Filter Options',
		description:
			'Toggleable filter sections in sidebars that can be collapsed to save space when not in use.'
	},
	{
		title: 'Content Previews',
		description:
			'Show content previews or summaries with the ability to expand for full content view.'
	},
	{
		title: 'Settings Sections',
		description: 'Group related settings that can be hidden or shown based on user needs.'
	}
];

export const metadata = {
	title: 'Collapsible - IXIR UI',
	description: 'Expandable container for showing and hiding content on demand.',
	componentTitle: 'Collapsible',
	componentDescription:
		'Toggle visibility of content sections with independent open/closed state and animated transitions.',
	summary: 'Show and hide a single content region with animated height',
	category: 'Layout' as const,
	componentType: 'compound' as const,
	status: 'stable' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Collapsible } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{ file: 'basic.svelte', title: 'Basic Collapsible', description: 'Simple collapsible section' },
	{
		file: 'controlled.svelte',
		title: 'Controlled Collapsible',
		description: 'Externally controlled open state'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Collapsible.Root':
		'Root container that manages the collapsible open/closed state and coordinates child components.',
	'Collapsible.Header':
		'Clickable header element that toggles the collapsible open/closed state. Can contain any content.',
	'Collapsible.Body':
		'Collapsible content area that expands and collapses with animated transitions based on the open state.',
	'Collapsible.Indicator':
		'Optional visual indicator (e.g., chevron icon) that rotates or changes to reflect the open/closed state.'
};
