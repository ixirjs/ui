const accessibilityFeatures = [
	'Use meaningful link text',
	"Add rel='noopener noreferrer' for external links",
	'Ensure sufficient color contrast',
	'Make focused links clearly visible',
	'Screen reader friendly navigation'
];

const useCases = [
	{
		title: 'Internal Navigation',
		description:
			'Link to pages within your application with consistent, styled anchor elements that match your design system.'
	},
	{
		title: 'External Links',
		description:
			'Link to external websites with target="_blank" and rel="noopener noreferrer" for security and UX best practices.'
	},
	{
		title: 'Inline Text Links',
		description:
			'Embed contextual links within paragraphs or body text with underline styling to signal clickability.'
	},
	{
		title: 'Navigation Menus',
		description:
			'Build navigation bars, sidebars, and breadcrumbs using consistently styled link components.'
	},
	{
		title: 'Call to Action',
		description:
			'Use styled link variants to create muted or destructive contextual links for secondary or dangerous actions.'
	}
];

export const metadata = {
	title: 'Link - IXIR UI',
	description: 'Accessible anchor component for internal and external navigation links.',
	componentTitle: 'Link',
	componentDescription:
		'Styled anchor element with consistent hover/active states and preset-based variants.',
	summary: 'Styled anchor element with active state and external link support',
	category: 'Navigation' as const,
	componentType: 'simple' as const,
	status: 'stable' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Link } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{ file: 'basic.svelte', title: 'Basic Link', description: 'Standard navigation link' },
	{ file: 'variants.svelte', title: 'Link Variants', description: 'Different link visual styles' },
	{ file: 'external.svelte', title: 'External Link', description: 'Link to an external resource' }
];
