const accessibilityFeatures = [
	'Proper semantic HTML structure',
	'Keyboard navigation for clickable cards',
	'ARIA attributes for interactive states',
	'Focus management and visible focus indicators',
	'Screen reader support for card content'
];

const useCases = [
	{
		title: 'Content Previews',
		description:
			'Display article summaries, blog post previews, or product overviews with title, description, and actions.'
	},
	{
		title: 'Dashboard Widgets',
		description:
			'Organize dashboard metrics, charts, and data visualizations into distinct, scannable cards.'
	},
	{
		title: 'Feature Highlights',
		description:
			'Showcase key features, benefits, or services in marketing pages with icons and call-to-action buttons.'
	},
	{
		title: 'User Profiles',
		description: 'Present user information, avatars, bio, and action buttons in profile cards.'
	},
	{
		title: 'Product Catalog',
		description:
			'Display products with images, prices, descriptions, and purchase actions in e-commerce grids.'
	},
	{
		title: 'Settings Panels',
		description:
			'Group related configuration options into cards for better organization in settings interfaces.'
	}
];

export const metadata = {
	title: 'Card - IXIR UI',
	description: 'Flexible container component for grouped content with headers, body, and footers.',
	componentTitle: 'Card',
	componentDescription:
		'Modular card for organizing content into distinct sections with header, body, media, and footer.',
	summary: 'Structured content container with header, body, and footer',
	category: 'Display' as const,
	componentType: 'compound' as const,
	status: 'stable' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Card } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'basic.svelte',
		title: 'Basic Card',
		description: 'Simple card with header, body, and footer'
	},
	{
		file: 'with-media.svelte',
		title: 'Card with Media',
		description: 'Card with image/media section'
	},
	{
		file: 'clickable.svelte',
		title: 'Clickable Card',
		description: 'Interactive card with click handler'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Card.Root':
		'Container component that provides the card structure, clickable behavior, and coordinates child components.',
	'Card.Header':
		'Header section typically containing the title, subtitle, and description at the top of the card.',
	'Card.Title': 'Main heading element for the card, displayed prominently in the header.',
	'Card.Subtitle': 'Secondary heading below the title, providing a brief additional descriptor.',
	'Card.Description':
		'Supporting text that provides additional context or detail beneath the title/subtitle.',
	'Card.Body':
		'Main content area for the card, containing the primary information or interactive elements.',
	'Card.Media':
		'Media container for images, videos, or other visual content, typically placed at the top of the card.',
	'Card.Footer': 'Bottom section for action buttons, metadata, or supplementary content.'
};
