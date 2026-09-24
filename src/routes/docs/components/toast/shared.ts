const presetCode = `
import { definePreset } from '@ixirjs/ui/preset';

const preset = definePreset({
	toast: () => ({
		class: 'relative flex w-80 flex-col gap-1 rounded-md border border-border bg-card p-4 pr-8 shadow-md backdrop-blur-xs',
		variants: {
			variant: {
				default: { class: 'bg-card text-card-foreground border-border' },
				info: { class: 'bg-info/5 text-info border-info/30' },
				success: { class: 'bg-success/10 text-success border-success/30' },
				warning: { class: 'bg-warning/10 text-warning border-warning/30' },
				error: { class: 'bg-destructive/10 text-destructive border-destructive/30' }
			}
		}
	}),
	'toast.title': () => ({
		class: 'text-sm font-medium leading-tight'
	}),
	'toast.description': () => ({
		class: 'text-sm opacity-80'
	}),
	'toast.close': () => ({
		class: 'absolute top-2 right-2 rounded p-1 opacity-50 transition-opacity hover:opacity-100'
	})
});`.trim();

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

const componentsSummary = [
	{ name: 'Toast.Root', description: 'Root container for a single toast notification' },
	{ name: 'Toast.Title', description: 'Title text linked to the root via aria-labelledby' },
	{
		name: 'Toast.Description',
		description: 'Supporting text linked to the root via aria-describedby'
	},
	{
		name: 'Toast.Close',
		description: 'Dismiss button that calls bond.close() on click or Enter / Space'
	},
	{ name: 'Toaster', description: 'Reactive manager class for imperative toast creation' }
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
	componentsSummary,
	presetCode,
	accessibility: accessibilityFeatures
};
