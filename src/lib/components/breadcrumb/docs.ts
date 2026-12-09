const accessibilityFeatures = [
	'Renders inside a nav element for landmark navigation',
	'Current page item can be marked with aria-current="page"',
	'Keyboard navigable links with visible focus indicators',
	'Default "/" separator is screen-reader friendly',
	'Semantic structure aids page orientation for screen reader users'
];

const useCases = [
	{
		title: 'Multi-level Navigation',
		description:
			"Show the user's current position within a nested site structure, such as product categories or documentation sections."
	},
	{
		title: 'E-commerce Category Paths',
		description:
			'Display the full path from root to a product page (e.g., Home > Electronics > Laptops) for quick back-navigation.'
	},
	{
		title: 'Documentation Sites',
		description:
			'Help readers understand where a page sits within the documentation hierarchy and navigate to parent sections quickly.'
	},
	{
		title: 'Admin Dashboards',
		description:
			'Provide context in complex admin UIs where users drill down through resources, settings, or records.'
	},
	{
		title: 'File Explorers',
		description:
			'Display the current directory path and allow users to jump to any parent directory in a file browser.'
	},
	{
		title: 'SEO Structured Data',
		description:
			'Complement JSON-LD breadcrumb schema markup with a visible, accessible breadcrumb trail on the page.'
	}
];

export const metadata = {
	title: 'Breadcrumb - IXIR UI',
	description: "Navigation component showing the user's location within a site hierarchy.",
	componentTitle: 'Breadcrumb',
	componentDescription:
		'Navigational breadcrumb showing current location with customizable separators and styling.',
	summary: 'Hierarchical trail showing the current page path',
	category: 'Navigation' as const,
	componentType: 'compound' as const,
	status: 'stable' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Breadcrumb } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{ file: 'basic.svelte', title: 'Basic Breadcrumb', description: 'Simple breadcrumb navigation' },
	{
		file: 'custom-separator.svelte',
		title: 'Custom Separator',
		description: 'Use custom separator between items'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Breadcrumb.Root':
		'Container element (renders as a div by default) that wraps all breadcrumb items and separators.',
	'Breadcrumb.Item':
		'Individual breadcrumb link or text node. Renders as an anchor by default; omit href for the current (non-linked) page item.',
	'Breadcrumb.Separator':
		'Visual separator between items. Renders "/" by default; pass custom content to override.'
};
