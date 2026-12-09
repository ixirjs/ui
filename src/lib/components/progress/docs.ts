const accessibilityFeatures = [
	'Uses role="progressbar" for screen-reader support',
	'Exposes aria-valuemin, aria-valuemax, and aria-valuenow attributes',
	'Omits aria-valuenow in indeterminate state as per ARIA spec',
	'Supports custom labels via the children snippet'
];

const useCases = [
	{
		title: 'File Uploads & Downloads',
		description:
			'Track the progress of file transfers with a determinate linear or circular indicator.'
	},
	{
		title: 'Loading States',
		description:
			'Use the indeterminate variant when the completion time is unknown, such as fetching remote data.'
	},
	{
		title: 'Task Completion',
		description:
			'Visualise how many steps of a multi-step workflow or onboarding flow have been completed.'
	},
	{
		title: 'Score & Stat Visualisation',
		description:
			'Display user scores, skill levels, or resource usage as circular or linear progress meters.'
	}
];

export const metadata = {
	title: 'Progress - IXIR UI',
	description: 'Linear and circular progress indicators with determinate and indeterminate states.',
	componentTitle: 'Progress',
	componentDescription:
		'Progress indicators inform users about the status of ongoing operations. Available in linear and circular variants with support for indeterminate animations.',
	summary: 'Linear and circular progress indicators with indeterminate support',
	category: 'Feedback' as const,
	componentType: 'simple' as const,
	status: 'stable' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { ProgressLinear, ProgressCircular } from '@ixirjs/ui/components/progress';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{ file: 'linear-basic.svelte', title: 'Basic', description: 'Determinate linear progress bar' },
	{
		file: 'linear-indeterminate.svelte',
		title: 'Indeterminate',
		description: 'Animated bar for unknown completion time'
	},
	{ file: 'circular-basic.svelte', title: 'Basic', description: 'Determinate circular progress' },
	{
		file: 'circular-indeterminate.svelte',
		title: 'Indeterminate',
		description: 'Spinning indicator for unknown duration'
	},
	{
		file: 'composition-label.svelte',
		title: 'Custom Label',
		description: 'Render a custom label after the progress bar using children'
	}
];
