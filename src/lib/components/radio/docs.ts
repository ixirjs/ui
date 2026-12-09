const accessibilityFeatures = [
	'Use proper grouping with fieldset/legend',
	'Associate labels with radio buttons',
	'Keyboard navigation (Arrow keys)',
	'Clear visual focus indicators',
	'Screen reader friendly'
];

const useCases = [
	{
		title: 'Single-choice Forms',
		description:
			'Present mutually exclusive options in forms where users must select exactly one value, such as gender, subscription tier, or payment method.'
	},
	{
		title: 'Settings and Preferences',
		description:
			'Allow users to choose between predefined options for app settings like theme, language, or notification frequency.'
	},
	{
		title: 'Survey Questions',
		description:
			'Render single-answer survey or quiz questions with clear, labeled options grouped under a shared question.'
	},
	{
		title: 'Filter Controls',
		description:
			'Build exclusive filter toggles for sorting or filtering data views, like choosing between ascending and descending order.'
	},
	{
		title: 'Shipping or Delivery Options',
		description:
			'Let users select one delivery method (standard, express, overnight) from a visually grouped set of options.'
	}
];

export const metadata = {
	title: 'Radio - IXIR UI',
	description:
		'Radio button component for selecting a single option from a group of mutually exclusive choices.',
	componentTitle: 'Radio',
	componentDescription:
		'Radio button for single selections with group support and full accessibility states.',
	summary: 'Radio button group for mutually exclusive selection',
	category: 'Form' as const,
	componentType: 'compound' as const,
	status: 'beta' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Radio } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{ file: 'basic.svelte', title: 'Basic Radio', description: 'Single radio button' },
	{
		file: 'group.svelte',
		title: 'Radio Group',
		description: 'Multiple radio buttons for single selection'
	},
	{
		file: 'disabled.svelte',
		title: 'Disabled Radio',
		description: 'Radio button in disabled state'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	Radio:
		'Individual radio input with an optional label. Manages checked state based on value comparison.',
	RadioGroup:
		'Container that groups multiple Radio inputs, synchronizing their selection state and shared name/disabled/required attributes.'
};
