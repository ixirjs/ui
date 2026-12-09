const accessibilityFeatures = [
	'Uses semantic <kbd> HTML element for keyboard input',
	'Shortcut renders a <span> with an aria-label listing all keys',
	'Screen reader announces the full shortcut via aria-label',
	'Sufficient color contrast for key labels'
];

const useCases = [
	{
		title: 'Keyboard Shortcuts',
		description: 'Display keyboard shortcuts in help menus, tooltips, or command palettes.'
	},
	{
		title: 'Hotkey Hints',
		description: 'Show inline hotkey hints next to menu items or toolbar actions.'
	},
	{
		title: 'Documentation',
		description: 'Document key bindings in tutorials or reference guides with semantic markup.'
	},
	{
		title: 'Command Palettes',
		description: 'Render shortcut hints alongside command entries in search or palette UIs.'
	}
];

export const metadata = {
	title: 'Kbd - IXIR UI',
	description: 'Keyboard key and shortcut display components.',
	componentTitle: 'Kbd',
	componentDescription:
		'Semantic keyboard key and shortcut components. Use Kbd for individual keys and Shortcut to compose multi-key combinations.',
	summary: 'Keyboard shortcut display styled as key cap badges',
	category: 'Display' as const,
	componentType: 'simple' as const,
	status: 'stable' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Kbd, Shortcut } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'basic.svelte',
		title: 'Individual Keys',
		description: 'Use Kbd to represent a single keyboard key.'
	},
	{
		file: 'shortcut-keys.svelte',
		title: 'Shortcut — keys prop',
		description: 'Pass an array of keys to render a key combination.'
	},
	{
		file: 'custom-separator.svelte',
		title: 'Custom Separator',
		description: "Override the default '+' separator with any string."
	},
	{
		file: 'manual-composition.svelte',
		title: 'Manual Composition',
		description: 'Use the children slot for full control over the shortcut layout.'
	},
	{
		file: 'inline.svelte',
		title: 'Inline Usage',
		description: 'Kbd and Shortcut can be embedded directly within prose text.'
	}
];
