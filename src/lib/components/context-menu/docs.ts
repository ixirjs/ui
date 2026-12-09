export const metadata = {
	title: 'Context Menu - IXIR UI',
	description: 'Context menu component triggered by right-click interactions.',
	componentTitle: 'Context Menu',
	componentDescription:
		'Right-click activated menu that appears at cursor position. Ideal for contextual actions and shortcuts.',
	summary: 'Right-click contextual menu for element-level actions',
	category: 'Overlay' as const,
	componentType: 'compound' as const,
	status: 'beta' as const,
	packageName: '@ixirjs/ui',
	importCode: `import { ContextMenu } from '@ixirjs/ui';`,
	accessibility: [
		'Right-click or Shift+F10 opens the menu on the trigger element',
		'Arrow keys navigate menu items',
		'Enter or Space activates a focused item',
		'Escape closes the menu'
	],
	useCases: [
		{
			title: 'Contextual actions at cursor position',
			description: 'Open a menu exactly where the user right-clicks'
		},
		{
			title: 'Row/item actions in dense data interfaces',
			description: 'Attach per-row menus without extra UI chrome'
		},
		{
			title: 'Right-click interactions without layout shift',
			description: 'Non-destructive overlay that keeps the page stable'
		}
	]
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'basic.svelte',
		title: 'Basic Zone',
		description: 'Right-click the zone to open the menu'
	},
	{ file: 'button.svelte', title: 'On Button', description: 'Use Button as the trigger base' },
	{ file: 'row.svelte', title: 'On DataGrid Row', description: 'Row-level context actions' }
];

/** What each part is for; the part list itself comes from the barrel (`src/docs/model.ts`). */
export const partNotes: Record<string, string> = {
	'ContextMenu.Root': 'Provides shared dropdown state and positioning',
	'ContextMenu.Trigger': 'Captures right-click and opens at pointer coordinates',
	'ContextMenu.Content': 'Floating menu container',
	'ContextMenu.Item': 'Actionable item with keyboard support',
	'ContextMenu.Divider': 'Visual separator between items',
	'ContextMenu.Group': 'Logical group of menu items',
	'ContextMenu.Title': 'Label for a menu-item group',
	'ContextMenu.Indicator': 'Popover state indicator',
	'ContextMenu.Tail': 'Optional popover tail'
};
