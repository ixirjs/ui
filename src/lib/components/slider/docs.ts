const accessibilityFeatures = [
	'Uses a native hidden input type="range" for robust keyboard and assistive technology support',
	'Supports keyboard interaction through the native range input semantics',
	'Exposes aria-valuemin, aria-valuemax, and aria-valuenow based on current slider state',
	'Supports aria-disabled and disabled behavior for non-interactive states',
	'Works with labels and forms via forwarded id and name props'
];

const useCases = [
	{
		title: 'Volume and Brightness Controls',
		description:
			'Provide smooth numeric adjustments for audio volume, media brightness, and similar linear controls.'
	},
	{
		title: 'Price and Value Filters',
		description:
			'Let users choose numeric thresholds such as max price, rating cutoffs, or distance radius in discovery screens.'
	},
	{
		title: 'Progress Scrubbing',
		description:
			'Allow users to scrub through timelines such as media playback, onboarding progress, or simulation states.'
	},
	{
		title: 'Fine-tuned Settings',
		description:
			'Expose granular settings like blur radius, opacity, animation speed, or sensitivity as constrained numeric values.'
	},
	{
		title: 'Vertical Control Rails',
		description:
			'Use vertical orientation for compact dashboards, editor sidebars, and mixer-like control panels.'
	}
];

export const metadata = {
	title: 'Slider - IXIR UI',
	description:
		'Accessible slider component for selecting numeric values across a configurable range.',
	componentTitle: 'Slider',
	componentDescription:
		'Single-value range input with bindable value, horizontal or vertical orientation, and customizable thumb and track rendering.',
	summary: 'Range input for selecting numeric values with thumb and track',
	category: 'Form' as const,
	componentType: 'simple' as const,
	status: 'beta' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Slider } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'basic.svelte',
		title: 'Basic Slider',
		description: 'Horizontal single-value slider with live binding'
	},
	{
		file: 'range.svelte',
		title: 'Custom Range',
		description: 'Slider with negative and decimal step values'
	},
	{
		file: 'vertical.svelte',
		title: 'Vertical Slider',
		description: 'Vertical orientation for compact control rails'
	},
	{
		file: 'custom.svelte',
		title: 'Custom Thumb and Track',
		description: 'Render custom snippets for thumb and track visuals'
	},
	{
		file: 'disabled.svelte',
		title: 'Disabled Slider',
		description: 'Non-interactive slider for locked or unavailable settings'
	}
];
