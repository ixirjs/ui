const accessibilityFeatures = [
	'Proper semantic form and input elements',
	'Label association with for/id attributes',
	'Keyboard navigation and focus management',
	'Built-in validation with aria-invalid and aria-errormessage',
	'Field.Error renders only while invalid, so aria-errormessage always points at live text',
	'Error messages announced as role="alert" when they appear',
	'Support for required and optional fields'
];

const useCases = [
	{
		title: 'Registration & Login Forms',
		description:
			'Build accessible sign-up and login forms with field-level validation, error messages, and label associations.'
	},
	{
		title: 'Settings & Profile Editing',
		description:
			'Create user settings panels where fields map to specific data keys, with schema-based validation and error feedback.'
	},
	{
		title: 'Multi-Step Forms',
		description:
			'Compose individual Field groups across steps in a wizard flow, with shared validation logic and state management.'
	},
	{
		title: 'Contact & Feedback Forms',
		description:
			'Collect user input like name, email, and message in a structured form with required field validation and submission handling.'
	},
	{
		title: 'Data Entry Interfaces',
		description:
			'Build admin or internal forms for creating or editing records (products, users, configurations) with rich input types and schema validation.'
	},
	{
		title: 'Checkout & Payment Forms',
		description:
			'Compose complex checkout flows with address, payment, and billing fields using consistent layout and field error display.'
	}
];

export const metadata = {
	title: 'Form & Field - IXIR UI',
	description:
		'Composable form and field components for building accessible, validated forms. Works with any Standard Schema library — Zod, Valibot, ArkType — with no adapter.',
	componentTitle: 'Form & Field',
	componentDescription:
		'Composable form components with Standard Schema validation, configurable trigger modes, and support for externally owned form state.',
	summary: 'Form layout with field validation and accessible error display',
	category: 'Form' as const,
	componentType: 'compound' as const,
	status: 'beta' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Form, Field } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{ file: 'basic.svelte', title: 'Basic Form', description: 'Simple form with labeled fields.' },
	{
		file: 'validated.svelte',
		title: 'Schema Validation',
		description:
			'A Standard Schema on the form — Zod here, but Valibot or ArkType work unchanged. Errors are routed to the field whose name matches the issue path.'
	},
	{
		file: 'external-errors.svelte',
		title: 'Externally Owned Errors',
		description:
			"Errors that come from outside the form — a server action, or Superforms' $errors store. No schema on the client."
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	Form: 'Root form element. Holds the schema or validation source, aggregates values and errors across its fields, and validates on submit. Renders as a semantic <form> element.',
	'Field.Root':
		'Container for a single form field. Manages the field bond (name, value, validation), and provides field context to all field parts.',
	'Field.Label':
		'Accessible label element automatically associated with the field control via the field bond. Exposes { field } in snippet children.',
	'Field.Control':
		'Wrapper component that connects an input element (Input.Root, Textarea.Root, etc.) to the field bond for value and validation state wiring. Exposes { field } in snippet children.',
	'Field.HelperText':
		'Helper text rendered under the field control for guidance, hints, or supporting context. Exposes { field } in snippet children.',
	'Field.Error':
		'Validation message for the field, rendered only while it is invalid. Defaults to the first error message; exposes { field } in snippet children for full control.'
};
