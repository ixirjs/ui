const accessibilityFeatures = [
	'Keyboard navigation support',
	'ARIA attributes for step status',
	'Focus management',
	'Screen reader announcements for step changes'
];

const useCases = [
	{
		title: 'Multi-step Forms',
		description:
			'Break complex registration or checkout forms into discrete, guided steps to reduce cognitive load and improve completion rates.'
	},
	{
		title: 'Onboarding Flows',
		description:
			'Guide new users through a structured onboarding sequence with progress indicators showing where they are in the process.'
	},
	{
		title: 'Installation Wizards',
		description:
			'Lead users through software setup or configuration processes with clear step indicators and back/next navigation.'
	},
	{
		title: 'Order or Booking Process',
		description:
			'Present e-commerce checkout or reservation flows (select, configure, confirm, pay) as sequential, trackable steps.'
	},
	{
		title: 'Progress Tracking',
		description:
			'Visualize progress through a workflow, project phase, or approval process with completed, active, and pending step states.'
	},
	{
		title: 'Educational Modules',
		description:
			'Structure learning paths or tutorials as steps with optional and required segments and linear or free navigation modes.'
	}
];

export const metadata = {
	title: 'Stepper - IXIR UI',
	description: 'Multi-step wizard component for guided workflows, forms, and onboarding processes.',
	componentTitle: 'Stepper',
	componentDescription:
		'Multi-step workflow component with linear/free navigation and animated transitions.',
	summary: 'Multi-step wizard with progress indicator and step navigation',
	category: 'Navigation' as const,
	componentType: 'compound' as const,
	status: 'stable' as const,
	depth: 'intermediate' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Stepper } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'basic.svelte',
		title: 'Basic Stepper',
		description: 'Navigate through steps with Previous / Next controls.'
	},
	{
		file: 'non-linear.svelte',
		title: 'Non-linear navigation',
		description: 'Without `linear`, every step header is reachable directly.'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Stepper.Root':
		'Root container managing the active step state, orientation, and linear progression mode.',
	'Stepper.Header':
		'Container for the step indicator row, typically rendered horizontally at the top.',
	'Stepper.Body': 'Container that renders the active step content area.',
	'Stepper.Content':
		'Displays the body content of the currently active step with optional enter/exit animations.',
	'Stepper.Footer':
		'Container for navigation buttons (Previous/Next) with access to the stepper bond for state.',
	'Step.Root':
		'Individual step item managing its own active, completed, optional, and disabled states.',
	'Step.Header': 'Clickable header area of a step that triggers step navigation when clicked.',
	'Step.Indicator':
		'Visual step number or icon indicator showing the step index or completion state.',
	'Step.Title': 'Title text for the step, displayed alongside the indicator.',
	'Step.Description':
		'Optional subtitle or description text for additional context about the step.',
	'Step.Separator': 'Visual line connecting adjacent step indicators in the header.',
	'Step.Body': 'Content area for the step, shown when this step is active in the stepper body.'
};
