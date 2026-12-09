const accessibilityFeatures = [
	'Use semantic ul or ol elements',
	'Ensure interactive items are keyboard accessible',
	'Proper ARIA attributes for custom lists',
	'Screen reader friendly structure'
];

const useCases = [
	{
		title: 'Navigation Menus',
		description:
			'Build sidebar navigation or dropdown menus with grouped, titled sections and clickable list items.'
	},
	{
		title: 'Settings Panels',
		description:
			'Display grouped settings categories with titles and dividers for organized, scannable interfaces.'
	},
	{
		title: 'Content Feeds',
		description:
			'Render lists of articles, notifications, or messages where each item may include icons, metadata, and actions.'
	},
	{
		title: 'Step-by-step Instructions',
		description:
			'Use ordered lists to present numbered instructions or ranked items in a clear sequence.'
	},
	{
		title: 'Feature Lists',
		description:
			'Enumerate product features, benefits, or comparison points with optional icons for visual emphasis.'
	},
	{
		title: 'Action Lists',
		description:
			'Create interactive item lists where users can click items to trigger actions like navigation or selection.'
	}
];

export const metadata = {
	title: 'List - IXIR UI',
	description:
		'Flexible list component for displaying collections of items with grouping, titles, and dividers.',
	componentTitle: 'List',
	componentDescription:
		'Structured list component with grouping, ordered/unordered variants, and interactive items.',
	summary: 'Structured list with item grouping, dividers, and icons',
	category: 'Display' as const,
	componentType: 'compound' as const,
	status: 'beta' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { List } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{ file: 'basic.svelte', title: 'Basic List', description: 'Simple list with items' },
	{
		file: 'grouped.svelte',
		title: 'List with Groups',
		description: 'List with section groups and titles'
	},
	{
		file: 'clickable.svelte',
		title: 'Clickable List',
		description: 'Interactive list items with click handlers'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'List.Root':
		'Root container element rendered as ul or ol depending on context. Manages layout and shared list styles.',
	'List.Item':
		'Individual list item rendered as an li element. Supports icons, actions, and clickable interactions.',
	'List.Group':
		'Groups related list items together, typically with visual separation or indentation.',
	'List.Title':
		'Section header within a grouped list, providing a label for a group of related items.',
	'List.Divider': 'Visual separator between sections or groups of items in the list.'
};
