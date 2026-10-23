import { renderPropsRow, type PropDefinition } from '$docs/types';

export const collapsibleRootProps: PropDefinition[] = [
	{
		name: 'data',
		type: 'any',
		default: 'undefined',
		description: 'Arbitrary payload carried on the Bond, returned by lookups and snippet props.'
	},
	{
		name: 'disabled',
		type: 'boolean',
		default: 'false',
		description: 'Disable the collapsible, preventing user interaction'
	},
	{
		name: 'factory',
		type: '(props: CollapsibleBondProps) => CollapsibleBond',
		default: 'undefined',
		description: 'Replaces the Bond constructor, so a family can be extended or fused.'
	},
	{
		name: 'onopenchange',
		type: '(value: boolean, context: StateChangeContext<CollapsibleBond, Event>) => void',
		default: 'undefined',
		description:
			'Semantic callback; runs after the open state commits, not when the toggle is clicked.'
	},
	{
		name: 'open',
		type: 'boolean',
		default: 'false',
		description: 'Whether the collapsible is open. Supports two-way binding with bind:open.'
	},
	{
		name: 'presets',
		type: 'CollapsiblePresets | undefined',
		default: 'undefined',
		description: 'Per-instance presentation overrides, one layer per part.'
	},
	{
		name: 'value',
		type: 'string',
		default: 'undefined',
		description: 'Current value of the control.'
	},
	renderPropsRow
];

export const collapsibleHeaderProps: PropDefinition[] = [renderPropsRow];

export const collapsibleBodyProps: PropDefinition[] = [
	{
		name: 'eager',
		type: 'boolean',
		default: 'undefined',
		description:
			'Builds the content at mount even while closed — for a `bind:this`, a mount-time read, or server-rendered content. By default it is built on its first open, then kept. Read once.'
	},
	renderPropsRow
];

export const collapsibleIndicatorProps: PropDefinition[] = [renderPropsRow];
