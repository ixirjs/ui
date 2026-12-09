const accessibilityFeatures = [
	'Uses appropriate ARIA role attributes',
	'Semantic HTML structure with proper heading hierarchy',
	'Sufficient color contrast ratios for all variants',
	'Keyboard accessible dismiss button with focus indicators',
	'Screen reader announcements for alert content',
	'Support for assistive technologies'
];

const useCases = [
	{
		title: 'System Notifications',
		description:
			'Display important system messages like updates, maintenance windows, or service disruptions to users.'
	},
	{
		title: 'Form Validation',
		description:
			'Show error messages, warnings, or success confirmations after form submissions or data validation.'
	},
	{
		title: 'User Feedback',
		description:
			'Provide immediate visual feedback for user actions like save operations, deletions, or updates.'
	},
	{
		title: 'Information Display',
		description:
			'Highlight important information, tips, or contextual help within the application interface.'
	},
	{
		title: 'Warning Messages',
		description:
			'Alert users to potential issues, rate limits, or actions that require their attention before proceeding.'
	},
	{
		title: 'Status Updates',
		description:
			'Communicate ongoing processes, connection status, or feature availability to users in real-time.'
	}
];

export const metadata = {
	title: 'Alert - IXIR UI',
	description: 'Display important messages and notifications to users.',
	componentTitle: 'Alert',
	componentDescription:
		'Contextual feedback component for notifications, errors, and warnings with icons and action buttons.',
	summary: 'Contextual status messages with title, description, and dismiss',
	category: 'Feedback' as const,
	componentType: 'compound' as const,
	status: 'stable' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Alert } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{ file: 'basic.svelte', title: 'Basic Alert', description: 'Simple alert with icon and title' },
	{
		file: 'variants.svelte',
		title: 'Alert Variants',
		description: 'Different alert styles for various contexts'
	},
	{
		file: 'dismissible.svelte',
		title: 'Dismissible Alert',
		description: 'Alert with close button'
	},
	{ file: 'actions.svelte', title: 'Alert with Actions', description: 'Alert with action buttons' }
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Alert.Root':
		'Container component that provides the alert structure and styling variant support.',
	'Alert.Icon':
		'Optional icon container that displays visual indicators matching the alert variant.',
	'Alert.Title': 'Heading element for the alert message, typically bold or emphasized text.',
	'Alert.Description':
		'Body text container providing detailed information about the alert message.',
	'Alert.CloseButton': 'Optional button surface for user-managed dismissal or custom actions.',
	'Alert.Actions': 'Container for action buttons or interactive elements related to the alert.'
};
