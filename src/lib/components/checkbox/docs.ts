const accessibilityFeatures = [
	'Uses role="checkbox" with aria-checked for correct screen reader semantics',
	'Supports aria-checked="mixed" for the indeterminate state',
	'Wraps a hidden native <input type="checkbox"> for form compatibility',
	'Click and keyboard (Space) support for toggling',
	'Associates with a <label> via id/for for an enlarged click target',
	'Disabled state prevents interaction and can be read by assistive technologies'
];

const useCases = [
	{
		title: 'Terms & Conditions',
		description:
			'Require users to explicitly agree to terms of service or privacy policies before submitting a form.'
	},
	{
		title: 'Multi-select Filters',
		description:
			'Allow users to filter content by selecting one or more categories, tags, or attributes simultaneously.'
	},
	{
		title: 'Preference Settings',
		description:
			'Let users configure notification preferences, feature toggles, or subscription options independently.'
	},
	{
		title: 'Bulk Selection',
		description:
			'Enable selecting multiple rows in a table for bulk actions like delete, export, or status update.'
	},
	{
		title: 'Todo Lists',
		description:
			'Mark individual tasks as complete or incomplete in a checklist or task management interface.'
	},
	{
		title: 'Indeterminate Parent Selection',
		description:
			'Use the indeterminate state for a parent checkbox that represents a partially-selected group of children.'
	}
];

export const metadata = {
	title: 'Checkbox - IXIR UI',
	description: 'Accessible checkbox input for boolean and multi-select form controls.',
	componentTitle: 'Checkbox',
	componentDescription:
		'Custom checkbox with checked, unchecked, and indeterminate states, group binding, and form compatibility.',
	summary: 'Single-checkbox or group selection with indeterminate support',
	category: 'Form' as const,
	componentType: 'simple' as const,
	status: 'stable' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Checkbox } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{ file: 'basic.svelte', title: 'Basic Checkbox', description: 'Simple checkbox with label' },
	{
		file: 'group.svelte',
		title: 'Checkbox Group',
		description: 'Multiple checkboxes for multi-select'
	},
	{
		file: 'indeterminate.svelte',
		title: 'Indeterminate State',
		description: 'Checkbox with indeterminate state for partial selection'
	},
	{ file: 'disabled.svelte', title: 'Disabled Checkbox', description: 'Checkbox in disabled state' }
];
