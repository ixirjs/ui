const accessibilityFeatures = [
	'ARIA attributes (aria-expanded, aria-haspopup)',
	'Keyboard navigation (Escape to close)',
	'Focus management',
	'Screen reader announcements',
	'Click outside to dismiss'
];

const useCases = [
	{
		title: 'User Account Menus',
		description:
			'Display user profile information, settings, and quick actions near the trigger button.'
	},
	{
		title: 'Contextual Help',
		description:
			'Show tooltips, hints, or additional information without navigating away from the current view.'
	},
	{
		title: 'Action Menus',
		description:
			'Present a list of actions or options related to a specific element (e.g., share, edit, delete).'
	},
	{
		title: 'Form Field Assistance',
		description:
			'Provide additional context, validation messages, or input suggestions near form fields.'
	},
	{
		title: 'Quick Previews',
		description:
			'Display preview content (e.g., image thumbnails, card details) when hovering or clicking on elements.'
	},
	{
		title: 'Filter Controls',
		description:
			'Show filter options or settings in a compact overlay without cluttering the main interface.'
	}
];

export const metadata = {
	title: 'Popover - IXIR UI',
	description: 'Floating content panel triggered by user interaction.',
	componentTitle: 'Popover',
	componentDescription:
		'Floating panel displaying rich content near a trigger element for contextual information or actions.',
	summary: 'Floating content panel with smart positioning and tail',
	category: 'Overlay' as const,
	componentType: 'compound' as const,
	status: 'beta' as const,
	depth: 'intermediate' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Popover } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'basic.svelte',
		title: 'Basic Popover',
		description: 'Simple popover with button trigger'
	},
	{
		file: 'tail.svelte',
		title: 'Popover with Tail',
		description: 'Popover with directional tail indicator'
	},
	{
		file: 'placement.svelte',
		title: 'Popover Placement',
		description: 'Control popover position relative to trigger'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Popover.Root':
		'Root container that manages the popover state, positioning, and behavior. Controls the open/close state and coordinates all child components.',
	'Popover.Trigger':
		'Interactive element that opens/closes the popover. Can be any clickable element like a button or link.',
	'Popover.Content':
		"Container for the popover's main content. Positioned relative to the trigger using floating-ui.",
	'Popover.Indicator':
		"Optional visual indicator (e.g., chevron icon) that reflects the popover's open/closed state.",
	'Popover.Tail':
		'Optional tail pointer that visually connects the popover content to its trigger element.'
};
