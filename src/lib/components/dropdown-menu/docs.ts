const accessibilityFeatures = [
	'Keyboard navigation (Arrow keys, Home, End, Escape)',
	'ARIA attributes (role="menu", role="menuitem")',
	'Focus management',
	'Screen reader support',
	'Click outside to close'
];

const useCases = [
	{
		title: 'Context Menus',
		description:
			'Show contextual actions available for specific UI elements or data items (right-click menus).'
	},
	{
		title: 'Action Lists',
		description: 'Display a list of available actions or commands that users can select from.'
	},
	{
		title: 'Navigation Menus',
		description: 'Create dropdown navigation menus for site navigation or application menu bars.'
	},
	{
		title: 'Command Palettes',
		description:
			'Build command palettes or quick action menus accessible via keyboard shortcuts or buttons.'
	},
	{
		title: 'Option Selectors',
		description: 'Present a list of options or choices without using traditional select elements.'
	},
	{
		title: 'Toolbars',
		description:
			'Create toolbar menus with grouped actions for text editors, design tools, or applications.'
	}
];

export const metadata = {
	title: 'Dropdown Menu - IXIR UI',
	description: 'Navigation dropdown menu component.',
	componentTitle: 'Dropdown Menu',
	componentDescription:
		'Contextual menu triggered by user interaction with support for nested items and keyboard navigation.',
	summary: 'Floating action menu anchored to a trigger element',
	category: 'Overlay' as const,
	componentType: 'compound' as const,
	status: 'stable' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { DropdownMenu } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'basic.svelte',
		title: 'Basic Dropdown Menu',
		description: 'Simple menu with navigation items'
	},
	{
		file: 'interactive.svelte',
		title: 'Interactive Menu',
		description: 'Menu items with click handlers'
	}
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'DropdownMenu.Root':
		'Root container that manages menu state and coordinates child components. Built on top of Popover.',
	'DropdownMenu.Trigger':
		'Interactive element that opens/closes the menu. Can be composed with Button or other components.',
	'DropdownMenu.Content':
		'Container for menu items. Positioned relative to trigger using floating-ui.',
	'DropdownMenu.Item':
		'Individual menu item that can execute actions when clicked. Supports keyboard navigation.'
};
