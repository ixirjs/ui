const accessibilityFeatures = [
	'Uses CSS Grid — maintains DOM order for screen readers and keyboard navigation',
	'No absolute positioning — parent container sizes naturally to its largest child',
	'bind:value tracks the topmost item reactively for programmatic control',
	'Works alongside ARIA attributes on individual Stack.Item elements'
];

const useCases = [
	{
		title: 'Image Overlays',
		description:
			'Layer captions, gradients, or badges directly over images without absolute positioning.'
	},
	{
		title: 'Loading States',
		description:
			'Overlay a spinner or skeleton over content while preserving the original layout dimensions.'
	},
	{
		title: 'Notification Badges',
		description:
			'Position a badge counter over a button or avatar while keeping both in document flow.'
	},
	{
		title: 'Layer Panels',
		description:
			'Build interactive layer managers (like in design tools) using Bond z-order methods.'
	},
	{
		title: 'Card Stacks',
		description: 'Create deck-of-cards UIs where cards can be brought to front programmatically.'
	}
];

export const metadata = {
	title: 'Stack - IXIR UI',
	description:
		'Layout component for layering elements in the same visual space using CSS Grid. Keeps elements in document flow so the parent sizes to its largest child.',
	componentTitle: 'Stack',
	componentDescription:
		'Layers multiple elements in the same visual space using CSS Grid with natural parent sizing and z-order control.',
	summary: 'Horizontal or vertical flex layout primitive with gap control',
	category: 'Layout' as const,
	componentType: 'compound' as const,
	status: 'stable' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Stack } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'vertical.svelte',
		title: 'Vertical Stack',
		description: 'Items stacked vertically (default)'
	},
	{
		file: 'horizontal.svelte',
		title: 'Horizontal Stack',
		description: 'Items arranged horizontally'
	},
	{ file: 'grid.svelte', title: 'Grid Stack', description: 'Items arranged in a grid' }
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Stack.Root': 'Creates the CSS Grid stacking context. All children share the same grid area.',
	'Stack.Item': 'An individual layer. Registers with StackState on mount for z-order tracking.'
};
