const accessibilityFeatures = [
	'Focus trap within drawer',
	'Escape key to close',
	'ARIA attributes (role="dialog", aria-modal)',
	'Returns focus to trigger on close',
	'Screen reader announcements',
	'Keyboard navigation support'
];

const useCases = [
	{
		title: 'Navigation Menus',
		description:
			'Slide-out navigation panels for mobile and responsive layouts, providing access to main app navigation.'
	},
	{
		title: 'Filters and Settings',
		description:
			"Show filtering options or settings panels that don't require full-page navigation."
	},
	{
		title: 'Shopping Carts',
		description:
			'Display shopping cart contents in a side panel for e-commerce applications without leaving the current page.'
	},
	{
		title: 'Notification Panels',
		description:
			'Show notifications, messages, or activity feeds in a drawer that slides in from the side.'
	},
	{
		title: 'Detail Views',
		description:
			'Display detailed information about selected items while keeping the main content visible.'
	},
	{
		title: 'Form Sidebars',
		description:
			'Present forms or data entry panels as side drawers for editing or creating content.'
	}
];

export const metadata = {
	title: 'Drawer - IXIR UI',
	description: 'Side panel that slides in from screen edge.',
	componentTitle: 'Drawer',
	componentDescription:
		'Side panel that slides in from screen edge, perfect for navigation menus and contextual content.',
	summary: 'Side panel that slides in from any screen edge with focus trap',
	category: 'Overlay' as const,
	componentType: 'compound' as const,
	status: 'stable' as const,
	depth: 'intermediate' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Drawer } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'notifications.svelte',
		title: 'Notifications Drawer',
		description: 'Right-side drawer showing a notification list.'
	},
	{
		file: 'navigation.svelte',
		title: 'Navigation Drawer',
		description: 'Left-side drawer used as a mobile nav menu.'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Drawer.Root':
		'Root container that manages drawer state, backdrop, and focus trap. Controls open/close state and slide direction.',
	'Drawer.Content':
		'Main container for drawer content. Slides in from specified edge (left, right, top, bottom).',
	'Drawer.Header': 'Optional header section for drawer title and close button.',
	'Drawer.Body': 'Main content area of the drawer.',
	'Drawer.Footer': 'Optional footer section for action buttons.',
	'Drawer.Title': 'Semantic title element with proper ARIA labeling.',
	'Drawer.Description': 'Semantic description for additional context to screen readers.',
	'Drawer.Backdrop': 'Overlay backdrop that dims the background when drawer is open.'
};
