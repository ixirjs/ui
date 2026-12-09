const valueCallbacks =
	'native event-only `oninput(event)` / `onchange(event)` and semantic `onvaluechange(value, context)`';
const numberCallbacks =
	'native event-only `oninput(event)` / `onchange(event)` and semantic `onnumberchange(number, context)`';
const fileCallbacks =
	'native event-only `oninput(event)` / `onchange(event)` and semantic `onfileschange(files, context)`';

const accessibilityFeatures = [
	'Proper label association with for/id',
	'Error message linking with aria-describedby',
	'Keyboard accessible',
	'Focus visible indicators',
	'Screen reader friendly'
];

const specializedControls = [
	{
		name: 'Text',
		preset: 'input.text',
		description:
			'`type="text"` specific control. Use instead of `Input.Control` for plain text — `Input.Control` will eventually route to specialized controls by type.',
		code: `<Input.Root>\n  <Input.TextControl bind:value={text} placeholder="Enter text..." />\n</Input.Root>`,
		props: `\`value\` (bindable), \`placeholder\`, \`disabled\`, \`readonly\`; ${valueCallbacks}.`
	},
	{
		name: 'Password',
		preset: 'input.password',
		description: 'Password input with a bindable show/hide toggle.',
		code: `<Input.Root>\n  <Input.PasswordControl bind:value={password} onvisiblechange={handleVisible} />\n</Input.Root>`,
		props: `\`value\` and \`visible\` (bindable); ${valueCallbacks}; semantic \`onvisiblechange(visible, context)\`.`
	},
	{
		name: 'File',
		preset: 'input.file',
		description:
			'File picker with `accept` filter, `multiple` support, and a customisable `triggerContent` snippet.',
		code: `<Input.Root>\n  <Input.FileControl bind:files accept="image/*" multiple />\n</Input.Root>`,
		props: `\`files\` (bindable \`File[]\`), \`accept\`, \`multiple\`, \`disabled\`, \`placeholder\`, \`triggerContent\` snippet; ${fileCallbacks}.`
	},
	{
		name: 'Number',
		preset: 'input.number',
		description: 'Numeric input with increment/decrement buttons.',
		code: `<Input.Root>\n  <Input.NumberControl bind:number={value} step={1} />\n</Input.Root>`,
		props: `\`number\` (bindable), \`step\` (default 1), \`min\`, \`max\`, \`disabled\`, \`placeholder\`, \`decrementContent\`, \`incrementContent\`; ${numberCallbacks}.`
	},
	{
		name: 'URL',
		preset: 'input.url',
		description:
			'URL input with syntax-highlighted overlay. Segments colored via `--input-hl-*` CSS variables.',
		code: `<Input.Root>\n  <Input.UrlControl bind:value={url} placeholder="https://example.com" />\n</Input.Root>`,
		props: `\`value\` (bindable), \`placeholder\`, \`disabled\`, \`readonly\`; ${valueCallbacks}.`
	},
	{
		name: 'Email',
		preset: 'input.email',
		description:
			'Email input with local/`@`/domain/TLD segment coloring via `--input-hl-*` CSS variables.',
		code: `<Input.Root>\n  <Input.EmailControl bind:value={email} />\n</Input.Root>`,
		props: `\`value\` (bindable), \`placeholder\`, \`disabled\`, \`readonly\`; ${valueCallbacks}.`
	},
	{
		name: 'Location',
		preset: 'input.location',
		description:
			'Coordinate input (lat, lng). Displays in decimal degrees (`"dd"`) or DMS (`"dms"`) format.',
		code: `<Input.Root>\n  <Input.LocationControl bind:value={coords} format="dd" />\n</Input.Root>`,
		props: `\`value\` (bindable \`"lat, lng"\` string), \`lat\` (bindable), \`lng\` (bindable), \`format\` (\`"dd"\` | \`"dms"\`), \`precision\` (default 6), \`disabled\`, \`readonly\`; ${valueCallbacks} with \`lat\` / \`lng\` in context.`
	},
	{
		name: 'Phone',
		preset: 'input.phone',
		description:
			'Phone number input with mask format. `#` = required digit, `[#]` = optional. Supports per-segment color mapping.',
		code: `<Input.Root>\n  <Input.PhoneControl bind:value={phone} format="(###) ###-####" />\n</Input.Root>`,
		props: `\`value\` (bindable digits only), \`format\` (mask string), \`segments\` (color map), \`placeholder\`, \`disabled\`, \`readonly\`; ${valueCallbacks}.`
	},
	{
		name: 'Time',
		preset: 'input.time',
		description:
			'Segment-based time picker. Supports 12/24h format, optional seconds, and rollover between segments.',
		code: `<Input.Root>\n  <Input.TimeControl bind:value={time} hourFormat={12} />\n</Input.Root>`,
		props: `\`value\` (bindable HH:MM or HH:MM:SS), \`hourFormat\` (\`12\` | \`24\`, default 24), \`seconds\` (boolean), \`date\` (bindable Date); ${valueCallbacks} with \`date\` in context.`
	},
	{
		name: 'DateTime',
		preset: 'input.datetime',
		description: 'Combined date + time picker with full rollover cascade across all segments.',
		code: `<Input.Root>\n  <Input.DateTimeControl bind:value={datetime} />\n</Input.Root>`,
		props: `\`value\` (bindable ISO datetime string), \`hourFormat\` (\`12\` | \`24\`), \`seconds\` (boolean), \`date\` (bindable Date); ${valueCallbacks} with \`date\` in context.`
	},
	{
		name: 'Date',
		preset: 'input.date',
		description: 'Date-only segment picker (YYYY-MM-DD).',
		code: `<Input.Root>\n  <Input.DateControl bind:value={date} />\n</Input.Root>`,
		props: `\`value\` (bindable YYYY-MM-DD string), \`date\` (bindable Date); ${valueCallbacks} with \`date\` in context.`
	},
	{
		name: 'OTP',
		preset: 'input.otp',
		description:
			'One-time password input with individual character slots, keyboard navigation, and paste support.',
		code: `<Input.Root>\n  <Input.OtpControl length={6} type="numeric" oncomplete={(code) => verify(code)} />\n</Input.Root>`,
		props: `\`value\` (bindable string), \`length\` (default 6), \`type\` (\`"numeric"\` | \`"alpha"\` | \`"alphanumeric"\`), \`oncomplete\` (fires once when fully filled); ${valueCallbacks}.`
	},
	{
		name: 'Color',
		preset: 'input.color',
		description:
			'Segmented CSS color editor. Auto-detects format from the value string. Use `Input.ColorSwatch` alongside it to show a live preview.',
		code: `<Input.Root>\n  <Input.ColorSwatch />\n  <Input.ColorControl bind:value={color} />\n</Input.Root>`,
		props: `\`value\` (bindable CSS color string), \`format\` (override auto-detect), \`alpha\` (force-show alpha segment); ${valueCallbacks}.\n\nSupported formats: \`named\`, \`hex\`, \`rgb\`, \`rgba\`, \`hsl\`, \`hsla\`, \`hwb\`, \`lab\`, \`lch\`, \`oklab\`, \`oklch\`, \`display-p3\`, \`srgb\`, \`srgb-linear\`, \`a98-rgb\`, \`prophoto-rgb\`, \`rec2020\`, \`xyz-d50\`, \`xyz-d65\`.`
	},
	{
		name: 'Currency',
		preset: 'input.currency',
		description:
			'Locale-aware currency input with `Intl.NumberFormat` formatted overlay. Arrow Up/Down to increment, Shift×10, Alt×0.1. Blur clamps to `min`/`max`.',
		code: `<Input.Root>\n  <Input.CurrencyControl currency="USD" locale="en-US" min={0} />\n</Input.Root>`,
		props: `\`value\` (bindable string), \`amount\` (bindable number), \`currency\` (ISO 4217, default \`"USD"\`), \`locale\` (default \`"en-US"\`), \`precision\` (default 2), \`min\`, \`max\`, \`step\`; ${valueCallbacks} with \`amount\` in context.`
	}
];

const useCases = [
	{
		title: 'Form Data Entry',
		description:
			'Collect user information in registration forms, profile updates, and data entry workflows.'
	},
	{
		title: 'Search Functionality',
		description:
			'Enable search queries in navigation bars, data tables, and content discovery interfaces.'
	},
	{
		title: 'Authentication',
		description: 'Capture credentials like email, username, and password in login and signup flows.'
	},
	{
		title: 'Settings and Configuration',
		description: 'Allow users to customize application settings, preferences, and account details.'
	},
	{
		title: 'Numeric Input',
		description:
			'Gather numeric data like quantities, prices, ages, or measurements with validation.'
	},
	{
		title: 'File Uploads',
		description: 'Enable file selection and upload functionality with the file input type variant.'
	}
];

export const metadata = {
	title: 'Input - IXIR UI',
	description:
		'Compound input component for forms and data entry, supporting icons, placeholder, and all HTML input types.',
	componentTitle: 'Input',
	componentDescription:
		'Flexible input component with icons, placeholders, and all HTML input types.',
	summary: 'Text input with optional prefix, suffix, and validation states',
	category: 'Form' as const,
	componentType: 'compound' as const,
	status: 'stable' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Input } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures,
	specializedControls
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'Input.Root':
		'Container component that provides the input structure and manages child components.',
	'Input.Control':
		'Native oninput/onchange callbacks are event-only; onvaluechange, onnumberchange, onfileschange, and ondatechange report semantic parsed state.',
	'Input.Icon': 'Optional icon or prefix/suffix element displayed alongside the input control.',
	'Input.Placeholder':
		'Animated placeholder label that floats above the input when focused or filled.',
	'Input.TextControl':
		'Plain text input, type="text" specific — the dedicated counterpart of Input.Control for text routing.',
	'Input.FileControl':
		'File picker with customisable trigger content, accept filter, and multiple selection support.',
	'Input.NumberControl': 'Numeric input with increment/decrement buttons and step control.',
	'Input.UrlControl': 'URL input with protocol prefix display and focus/blur overlay.',
	'Input.EmailControl': 'Email input with local/domain/TLD segment coloring.',
	'Input.LocationControl':
		'Coordinate input (lat, lng) in decimal degrees or DMS format with optional geolocation button.',
	'Input.PhoneControl':
		'Phone number input with mask format, optional digit slots, and segment color mapping.',
	'Input.TimeControl': 'Segment-based time picker with 12/24h format and optional seconds.',
	'Input.DateTimeControl': 'Segment-based date + time picker (datetime-local), optional seconds.',
	'Input.DateControl': 'Segment-based date-only picker (YYYY-MM-DD).',
	'Input.OtpControl':
		'One-time password slots with keyboard navigation, paste support, and oncomplete callback.',
	'Input.ColorControl':
		'Segmented CSS color editor with auto-detection across 17 formats including named colors.',
	'Input.ColorSwatch':
		'Color swatch preview inside an Input.Root, reads the current color value from the Bond.',
	'Input.CurrencyControl':
		'Locale-aware currency input with Intl.NumberFormat overlay, min/max/step, and arrow key increment.'
};
