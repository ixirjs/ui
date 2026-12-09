const accessibilityFeatures = [
	'Proper label association',
	'Error message linking',
	'Keyboard accessible',
	'Resize handle visible',
	'Screen reader friendly'
];

const useCases = [
	{
		title: 'Message Composition',
		description:
			'Provide a multi-line text input for composing messages, emails, or comments in chat and communication interfaces.'
	},
	{
		title: 'Form Long-text Fields',
		description:
			'Capture longer user inputs like addresses, bios, descriptions, or feedback in form submissions.'
	},
	{
		title: 'Code or Markdown Editors',
		description:
			'Use as a base for simple code snippet editors or markdown input fields with monospace fonts and resizing control.'
	},
	{
		title: 'Product or Content Descriptions',
		description:
			'Allow authors to enter multi-line product descriptions, blog post excerpts, or content summaries in CMS interfaces.'
	},
	{
		title: 'Support Ticket Forms',
		description:
			'Collect detailed issue descriptions or support requests in help desk and customer service forms.'
	}
];

export const metadata = {
	title: 'Textarea - IXIR UI',
	description: 'Multi-line text input component for capturing longer text content in forms.',
	componentTitle: 'Textarea',
	componentDescription:
		'Multi-line text input with character limits, validation, and configurable dimensions.',
	summary: 'Multi-line text input with resize support',
	category: 'Form' as const,
	componentType: 'compound' as const,
	status: 'beta' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Textarea } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{ file: 'basic.svelte', title: 'Basic Textarea', description: 'Multi-line text input' },
	{
		file: 'auto-resize.svelte',
		title: 'Auto-resize Textarea',
		description: 'Textarea that grows with content'
	},
	{ file: 'disabled.svelte', title: 'Disabled Textarea', description: 'Textarea in disabled state' }
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Textarea.Root':
		'Wrapper container for the textarea, providing layout context and preset styling for the field group.',
	'Textarea.Control':
		'The actual textarea input element with full support for value, placeholder, rows, cols, maxlength, and validation attributes.'
};
