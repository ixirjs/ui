const accessibilityFeatures = [
	'Full ARIA attributes support with proper roles (combobox, listbox, option)',
	'Keyboard navigation (Arrow keys to navigate, Escape to close, Enter to select)',
	'Screen reader announcements for selection changes',
	'Focus management with proper focus trapping',
	'aria-activedescendant for highlighted items',
	'aria-multiselectable for multiple selection mode',
	'Proper labeling and descriptions'
];

const useCases = [
	{
		title: 'Single Value Selection',
		description:
			'Allow users to pick one option from a list, like selecting a country, category, or status — with type-ahead support for fast navigation.'
	},
	{
		title: 'Multi-Select Tagging',
		description:
			'Enable selecting multiple values (e.g., tags, skills, team members) that render as removable chips in the trigger area.'
	},
	{
		title: 'Searchable Dropdowns',
		description:
			'Filter a long list of options in real-time as the user types, ideal for currency pickers, user lookups, or product selectors.'
	},
	{
		title: 'Form Fields',
		description:
			'Replace native <select> elements in forms with a richer UI that supports icons, custom rendering, and validation integration.'
	},
	{
		title: 'Async Data Loading',
		description:
			'Load options dynamically from an API as the user types, supporting use cases like location search or user autocomplete.'
	},
	{
		title: 'Custom Entry Creation',
		description:
			'In multiple mode, allow users to type and press Enter to create custom values not in the predefined list.'
	}
];

export const metadata = {
	title: 'Combobox - IXIR UI',
	description:
		'Accessible combobox with single/multiple selection, search filtering, and keyboard navigation. Built on Dropdown and Popover.',
	componentTitle: 'Combobox',
	componentDescription:
		'Flexible combobox with text input, dropdown list, single/multiple selection, filtering, and keyboard navigation.',
	summary: 'Searchable input that filters a dropdown list of options',
	category: 'Form' as const,
	componentType: 'compound' as const,
	status: 'beta' as const,
	depth: 'intermediate' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Combobox } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'single.svelte',
		title: 'Single Selection',
		description: 'Combobox for selecting a single value'
	},
	{
		file: 'multiple.svelte',
		title: 'Multiple Selection',
		description: 'Combobox supporting multiple selected values'
	},
	{
		file: 'filter.svelte',
		title: 'Searchable / Filtered',
		description: 'Combobox with real-time search filtering'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Combobox.Root':
		'Root container that manages selection state (value/values, label/labels), open state, and coordinates all child components. Supports single and multiple selection modes.',
	'Combobox.Trigger':
		'Interactive element that opens/closes the combobox dropdown. Typically composed with Input.Root via the base prop to look like a text input.',
	'Combobox.Control':
		'Text input control within the trigger. Displays the selected label in single mode and serves as a filter/search input. Supports placeholder.',
	'Combobox.Item':
		'Individual selectable option in the dropdown list. Handles selection state, keyboard highlight, and click events.',
	'Combobox.Selections':
		'Renders all currently selected items as chips/badges. Used in multiple selection mode, typically inside the trigger.',
	'Combobox.Content':
		'Dropdown container for the list of items. Positioned relative to the trigger using floating-ui. Can contain search inputs and scrollable lists. Reused from Select.',
	'Combobox.Selection': 'Individual selected item badge with a remove button. Reused from Select.',
	'Combobox.Placeholder': 'Placeholder element shown when no item is selected. Reused from Select.',
	'Combobox.Tail':
		'Visual indicator element for the dropdown trigger (e.g., chevron icon). Reused from Select.',
	'Combobox.Indicator':
		'Visual indicator element for the dropdown trigger (e.g., chevron icon). Reused from Select.',
	'Combobox.Group':
		'Grouping helper for organizing items with titles and separators inside the dropdown content. Reused from Select.',
	'Combobox.Title':
		'Grouping helper for organizing items with titles and separators inside the dropdown content. Reused from Select.',
	'Combobox.Divider':
		'Grouping helper for organizing items with titles and separators inside the dropdown content. Reused from Select.'
};
