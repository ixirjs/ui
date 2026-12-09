const accessibilityFeatures = [
	'Keyboard navigation (Arrow keys, Home, End)',
	'ARIA attributes (role="region", aria-expanded)',
	'Focus management between items',
	'Screen reader announcements',
	'Automatic ID generation for ARIA labeling'
];

const useCases = [
	{
		title: 'FAQ Sections',
		description:
			'Display frequently asked questions in an organized, expandable format that users can browse through easily.'
	},
	{
		title: 'Settings Panels',
		description:
			'Organize application settings into collapsible categories for better information hierarchy and usability.'
	},
	{
		title: 'Documentation Navigation',
		description:
			'Structure documentation sections with expandable topics, allowing users to focus on relevant information.'
	},
	{
		title: 'Product Features',
		description:
			'Showcase product features or specifications in an organized accordion format on marketing pages.'
	},
	{
		title: 'Form Sections',
		description:
			'Break down long forms into manageable sections that users can expand as they progress through the form.'
	},
	{
		title: 'Content Organization',
		description:
			'Organize large amounts of related content in a compact, scannable format that reduces initial page length.'
	}
];

export const metadata = {
	title: 'Accordion - IXIR UI',
	description: 'Collapsible content sections for organizing information in a space-efficient way.',
	componentTitle: 'Accordion',
	componentDescription:
		'Collapsible content sections for FAQs and settings with single/multiple open items and keyboard navigation.',
	summary: 'Collapsible content sections with single or multi-open support',
	category: 'Layout' as const,
	componentType: 'compound' as const,
	status: 'stable' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Accordion, AccordionItem } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'basic.svelte',
		title: 'Basic Accordion',
		description: 'Simple accordion with collapsible sections'
	},
	{
		file: 'collapsible.svelte',
		title: 'Collapsible Accordion',
		description: 'All items can be collapsed simultaneously'
	},
	{
		file: 'multiple.svelte',
		title: 'Multiple Mode',
		description: 'Allow multiple sections to be open at once'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	Accordion:
		'Root container that manages accordion state. Controls whether one or multiple items can be open simultaneously, and whether items can all be collapsed.',
	'AccordionItem.Root':
		'Individual accordion item container. Can be disabled independently from the root accordion.',
	'AccordionItem.Header':
		'Clickable header button that toggles the accordion item open/closed. Can contain text, icons, or custom content.',
	'AccordionItem.Body':
		"Collapsible content area that reveals or hides based on the item's open state with animated transitions.",
	'AccordionItem.Indicator':
		"Optional visual indicator (chevron/arrow icon) that rotates to reflect the item's open/closed state."
};
