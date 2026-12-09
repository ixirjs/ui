const useCases = [
	{
		title: 'Form Submissions',
		description:
			'Primary actions in forms like submit, save, or confirm operations that trigger data processing.'
	},
	{
		title: 'Navigation Actions',
		description:
			'Trigger navigation to different pages or sections, such as "Learn More" or "Get Started" buttons.'
	},
	{
		title: 'Dialog Controls',
		description:
			'Control dialog flows with action buttons like Cancel, Confirm, Delete, or Save in modal interfaces.'
	},
	{
		title: 'Data Operations',
		description:
			'Execute operations on data such as export, download, refresh, or filter in dashboards and tables.'
	},
	{
		title: 'Interactive Features',
		description:
			'Enable user interactions like like, share, bookmark, or follow in social and content platforms.'
	},
	{
		title: 'Call-to-Action',
		description:
			'Highlight primary conversion points in marketing pages such as sign-up, purchase, or trial buttons.'
	}
];

const accessibilityFeatures = [
	'Proper semantic button element with role',
	'Keyboard navigation support (Enter and Space keys)',
	'Focus management with visible focus indicators',
	'Screen reader compatible with proper ARIA attributes',
	'Disabled state handling with aria-disabled',
	'Clear visual feedback for all interactive states'
];

export const metadata = {
	title: 'Button - IXIR UI',
	description: 'Interactive button component for triggering actions and events.',
	componentTitle: 'Button',
	componentDescription:
		'Versatile button with full HTML support, preset styling, disabled states, and icon content.',
	summary: 'Interactive element for triggering actions and navigation',
	category: 'Form' as const,
	componentType: 'simple' as const,
	status: 'stable' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Button } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'basic.svelte',
		title: 'Basic Button',
		description: 'Simple button with default styling.'
	},
	{
		file: 'variants.svelte',
		title: 'Button Variants',
		description: 'Different visual styles for various contexts.'
	},
	{
		file: 'sizes.svelte',
		title: 'Button Sizes',
		description: 'Different sizes for various use cases.'
	},
	{
		file: 'disabled.svelte',
		title: 'Disabled State',
		description: 'Disabled buttons are non-interactive.'
	},
	{
		file: 'as-link.svelte',
		title: 'As a link',
		description: 'Same component, a real anchor — href and target still work.'
	}
];
