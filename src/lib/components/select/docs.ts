const accessibilityFeatures = [
	'Keyboard navigation (Arrow keys, Enter, Escape)',
	'ARIA attributes (role="menu", role="menuitem")',
	'Focus management',
	'Screen reader support',
	'Click outside to close',
	'Multiple selection support'
];

const useCases = [
	{
		title: 'Action Menus',
		description:
			'Display a list of actions or commands that users can select from (e.g., file operations, user actions).'
	},
	{
		title: 'Filter Controls',
		description:
			'Provide filtering options for data tables, lists, or search results with single or multiple selection.'
	},
	{
		title: 'Item Selection',
		description:
			'Allow users to select one or more items from a list with search and filtering capabilities.'
	},
	{
		title: 'Navigation Menus',
		description: 'Create dropdown navigation menus for site navigation or contextual menu options.'
	},
	{
		title: 'Form Field Replacements',
		description:
			'Replace traditional select elements with more customizable and feature-rich select components.'
	},
	{
		title: 'Context Menus',
		description: 'Show contextual actions or options related to specific UI elements or data items.'
	}
];

export const metadata = {
	title: 'Select - IXIR UI',
	description: 'Select component for actions and options.',
	componentTitle: 'Select',
	componentDescription:
		'Flexible select with single/multiple selection, search, and advanced composition via Dropdown and Popover.',
	summary: 'Styled select with grouped options and keyboard navigation',
	category: 'Form' as const,
	componentType: 'compound' as const,
	status: 'stable' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Select } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{ file: 'basic.svelte', title: 'Basic Select', description: 'Simple dropdown select' },
	{
		file: 'multiple.svelte',
		title: 'Multiple Select',
		description: 'Select with multiple value support'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Select.Root':
		'Root container that manages select state, selection values, and coordinates all child components. Supports single or multiple selection modes.',
	'Select.Trigger':
		'Interactive element that opens/closes the select. Can be composed with other components like Input or Button.',
	'Select.Content':
		'Container for select items. Positioned relative to trigger using floating-ui. Can contain search inputs and scrollable lists.',
	'Select.Item':
		'Individual selectable item in the select. Handles selection state and keyboard navigation.',
	'Select.Query':
		'Search input component for filtering select items. Integrates with filterSelectData utility.',
	'Select.Selections':
		'Displays currently selected items in multiple selection mode. Typically shown in the trigger area.',
	'Select.Selection':
		'Individual selected item representation with remove functionality in multiple selection mode.',
	'Select.Placeholder': 'Placeholder text shown when no items are selected.'
};
