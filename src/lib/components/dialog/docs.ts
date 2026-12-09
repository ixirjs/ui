const accessibilityFeatures = [
	'Focus trapped within dialog',
	'Escape key to close',
	'Proper ARIA attributes (role="dialog", aria-modal)',
	'Returns focus to trigger on close',
	'Screen reader announcements',
	'Keyboard navigation support'
];

const useCases = [
	{
		title: 'Critical User Decisions',
		description:
			'Display important confirmations or warnings that require explicit user action before proceeding (e.g., delete confirmations, irreversible actions).'
	},
	{
		title: 'Form Submissions',
		description:
			'Present complex forms or multi-step workflows in a focused overlay without navigating away from the current page.'
	},
	{
		title: 'Content Previews',
		description:
			'Show detailed information, images, or media content in an expanded view while maintaining context of the main page.'
	},
	{
		title: 'Authentication Flows',
		description:
			'Handle login, registration, or password reset flows in a modal overlay for seamless user experience.'
	},
	{
		title: 'Settings and Preferences',
		description:
			'Display application or user settings that need immediate attention without navigating to a separate page.'
	},
	{
		title: 'Notifications and Alerts',
		description:
			'Show important system messages, updates, or alerts that require user acknowledgment or action.'
	}
];

export const metadata = {
	title: 'Dialog - IXIR UI',
	description: 'Modal dialog for important user interactions.',
	componentTitle: 'Dialog',
	componentDescription:
		'Modal dialog for important user interactions that captures focus and requires user action.',
	summary: 'Accessible modal overlay for critical user interactions',
	category: 'Overlay' as const,
	componentType: 'compound' as const,
	status: 'stable' as const,
	depth: 'intermediate' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Dialog } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'basic.svelte',
		title: 'Basic Dialog',
		description: 'Modal dialog with a trigger button — no manual open state needed.'
	},
	{
		file: 'destructive.svelte',
		title: 'Destructive Action',
		description: 'Confirmation dialog for irreversible actions.'
	},
	{
		file: 'controlled.svelte',
		title: 'Controlled state',
		description: 'bind:open plus onopenchange — the readout reports every close reason.'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Dialog.Root':
		'Root container that manages the dialog state, backdrop, and focus trap. Controls the open/close state and coordinates all child components.',
	'Dialog.Content':
		'Main container for the dialog content. Positioned centrally and handles enter/exit animations.',
	'Dialog.Header':
		'Optional header section for dialog title and close button. Typically contains the dialog title and dismiss controls.',
	'Dialog.Body':
		'Main content area of the dialog. Contains the primary content, forms, or information.',
	'Dialog.Footer':
		'Optional footer section for action buttons. Typically contains confirm/cancel buttons or other actions.',
	'Dialog.Title': 'Semantic title element with proper ARIA labeling for accessibility.',
	'Dialog.Description':
		'Semantic description element for providing additional context to screen readers.',
	'Dialog.CloseButton':
		'Pre-configured button component that closes the dialog when clicked. Automatically wired to dialog state.'
};
