const accessibilityFeatures = [
	'ARIA tree role',
	'Keyboard navigation (Arrow keys)',
	'aria-expanded state',
	'Focus management',
	'Screen reader friendly'
];

const useCases = [
	{
		title: 'File System Browsers',
		description:
			'Display directory and file structures with expandable folder nodes and nested file items.'
	},
	{
		title: 'Organization Charts',
		description:
			'Render hierarchical org structures with nested groups and team members as expandable tree nodes.'
	},
	{
		title: 'Category Navigation',
		description:
			'Build nested category trees for e-commerce filters, taxonomy browsers, or content classification.'
	},
	{
		title: 'JSON or XML Viewers',
		description:
			'Visualize structured data like JSON objects or XML elements as an expandable tree for debugging or exploration.'
	},
	{
		title: 'Documentation Sidebar',
		description:
			'Create a hierarchical docs navigation with expandable section groups and nested page links.'
	},
	{
		title: 'Permission Trees',
		description: 'Display and manage nested permission or role hierarchies in admin interfaces.'
	}
];

export const metadata = {
	title: 'Tree - IXIR UI',
	description: 'Hierarchical tree view component for displaying expandable nested data structures.',
	componentTitle: 'Tree',
	componentDescription:
		'Recursive tree component for hierarchical data with expandable nodes and unlimited depth.',
	summary: 'Collapsible hierarchical data display with expand and select',
	category: 'Display' as const,
	componentType: 'compound' as const,
	status: 'beta' as const,
	depth: 'intermediate' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Tree } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'file-tree.svelte',
		title: 'File Tree',
		description: 'Nested Tree.Root components — each node is a Tree.Root with Header + Body.'
	},
	{
		file: 'recursive.svelte',
		title: 'Recursive data',
		description: 'Render arbitrary depth from a data structure with one recursive snippet.'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Tree.Root':
		'Root node container that manages the open/closed expanded state. Bindable open prop for controlled usage.',
	'Tree.Header':
		'Clickable header element that toggles the expanded/collapsed state of the tree node when clicked.',
	'Tree.Body':
		'Collapsible content container for nested tree items, shown when the node is expanded.'
};
