const accessibilityFeatures = [
	'ARIA tabs pattern (`role="tablist"` on `Tabs.Header`, `role="tab"` on `Tab.Header`, `role="tabpanel"` on `Tab.Body`)',
	'`aria-controls` linking each tab trigger to its content panel',
	'`aria-labelledby` / `aria-describedby` on content panels',
	'`aria-disabled` reflects the `disabled` prop on `Tab.Root`',
	'`aria-orientation="horizontal"` on the root container',
	'`data-active` attribute on both header and body for CSS state targeting'
];

const useCases = [
	{
		title: 'Content Organization',
		description:
			'Organize related content into separate, switchable panels for better information architecture and user navigation.'
	},
	{
		title: 'Settings Interfaces',
		description:
			'Group different categories of settings (account, privacy, notifications) into tabs for easier management.'
	},
	{
		title: 'Dashboard Views',
		description:
			'Switch between different data views or reports without page navigation (analytics, performance, reports).'
	},
	{
		title: 'Product Details',
		description:
			'Display product information across multiple tabs (overview, specifications, reviews, related items).'
	},
	{
		title: 'Documentation',
		description:
			'Present code examples, API reference, and guides in tabbed interface for better developer experience.'
	},
	{
		title: 'Multi-step Forms',
		description:
			'Break complex forms into logical sections accessed via tabs while maintaining context.'
	}
];

export const metadata = {
	title: 'Tabs - IXIR UI',
	description: 'Organize content into multiple panels.',
	componentTitle: 'Tabs',
	componentDescription:
		'Tabbed interface for organizing content into separate views with keyboard navigation and active state management.',
	summary: 'Tab panel navigation for organizing grouped content',
	category: 'Navigation' as const,
	componentType: 'compound' as const,
	status: 'beta' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Tabs, Tab } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{ file: 'basic.svelte', title: 'Basic Tabs', description: 'Standard tabbed navigation.' },
	{
		file: 'controlled.svelte',
		title: 'Controlled tabs',
		description:
			'Drive the active tab from outside the tab list — a wizard, a route parameter, or a validation jump.'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Tabs.Root':
		'Root container that manages the active tab state and coordinates all child components.',
	'Tabs.Header':
		'Container for tab triggers. Typically renders as a horizontal list of clickable tabs.',
	'Tabs.Body': 'Container for tab content panels.',
	'Tabs.Content': "Renders the active tab's content. Automatically switches based on selected tab.",
	'Tab.Root': 'Individual tab item that contains both the header (trigger) and body (content).',
	'Tab.Header': 'Clickable tab trigger element that switches to this tab when activated.',
	'Tab.Body': 'Content panel for this specific tab, shown when tab is active.',
	'Tab.Description': 'Optional description or subtitle for the tab content.'
};
