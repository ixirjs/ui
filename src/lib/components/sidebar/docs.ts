const accessibilityFeatures = [
	'Keyboard navigation (Escape to close)',
	'Focus trap when open',
	'ARIA attributes for navigation',
	'Screen reader announcements',
	'Backdrop click to dismiss'
];

const useCases = [
	{
		title: 'Navigation Drawers',
		description:
			'Implement collapsible navigation panels that slide in from the left or right edge to display menus, links, or filters.'
	},
	{
		title: 'Detail Panels',
		description:
			'Show contextual details or metadata for a selected item without navigating away from the main content view.'
	},
	{
		title: 'Filter and Search Panels',
		description:
			'Reveal advanced filter controls or search options in a side panel to keep the main UI uncluttered.'
	},
	{
		title: 'Dashboard Widgets',
		description:
			'Expand collapsible sidebar sections to display charts, stats, or additional data alongside the primary content area.'
	},
	{
		title: 'Settings Panels',
		description:
			'Slide in application or page-level settings alongside the content being edited or viewed.'
	}
];

export const metadata = {
	title: 'Sidebar - IXIR UI',
	description:
		'Collapsible side panel component for navigation drawers, detail views, and filter panels.',
	componentTitle: 'Sidebar',
	componentDescription:
		'Collapsible side panel with left/right placement, smooth animations, and state binding.',
	summary: 'Collapsible navigation sidebar with header, body, and footer',
	category: 'Layout' as const,
	componentType: 'compound' as const,
	status: 'beta' as const,
	depth: 'intermediate' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Sidebar } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'basic.svelte',
		title: 'Basic Sidebar',
		description: 'Collapsible sidebar with icon + text navigation. Collapses to icon-only mode.'
	},
	{
		file: 'right-side.svelte',
		title: 'Trailing edge and commit callback',
		description:
			'An inspector panel on the right, with `onopenchange` firing after the transition commits.'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Sidebar.Root':
		'Root container that manages the open/closed state and provides the sidebar context to child components.',
	'Sidebar.Content':
		'The animated sidebar panel that slides in/out. Accepts width, enter/exit animations, and custom styling.'
};
