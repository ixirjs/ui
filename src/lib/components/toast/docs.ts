const accessibilityFeatures = [
	'Toast.Root renders with role="status" and aria-live="polite" by default so screen readers announce new toasts; inside a Toaster region that is already aria-live, pass politeness="off" so nothing is announced twice, or "assertive" for role="alert"',
	'Toast.Title and Toast.Description are linked via aria-labelledby / aria-describedby',
	'Toast.Close has aria-label="Dismiss notification" and responds to Enter / Space',
	'aria-disabled reflects the disabled state on the root element'
];

const useCases = [
	{
		title: 'Action Confirmation',
		description:
			'Provide immediate feedback after user actions like save, delete, or update operations complete successfully.'
	},
	{
		title: 'Error Notifications',
		description:
			"Display non-critical error messages that don't require immediate attention or block workflow."
	},
	{
		title: 'Background Process Updates',
		description:
			'Notify users about completed background tasks like file uploads, downloads, or data syncing.'
	},
	{
		title: 'Status Changes',
		description:
			'Communicate real-time status updates like connection loss/restore, offline mode, or feature toggles.'
	}
];

export const metadata = {
	title: 'Toast - IXIR UI',
	description: 'Display brief, temporary notifications to users.',
	componentTitle: 'Toast',
	componentDescription:
		'Temporary notification that appears at the screen edge for non-intrusive feedback and system messages.',
	summary: 'Temporary notification messages with position and duration control',
	category: 'Feedback' as const,
	componentType: 'simple' as const,
	status: 'stable' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Toast, Toaster } from '@ixirjs/ui/components/toast';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'variants.svelte',
		title: 'Toast Variants',
		description: 'Trigger different toast types using the Toaster manager.'
	},
	{
		file: 'declarative.svelte',
		title: 'Declarative',
		description: 'Toast.Root owned entirely by markup — no manager required.'
	},
	{
		file: 'auto-dismiss.svelte',
		title: 'Auto-dismiss',
		description: 'Pass duration to auto-close after the given number of milliseconds.'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Toast.Root': 'Root container for a single toast notification',
	'Toast.Title': 'Title text linked to the root via aria-labelledby',
	'Toast.Description': 'Supporting text linked to the root via aria-describedby',
	'Toast.Close': 'Dismiss button that calls bond.close() on click or Enter / Space'
};
