import { renderPropsRow, type PropDefinition } from '$docs/types';

export const alertRootProps: PropDefinition[] = [
	{
		name: 'disabled',
		type: 'boolean',
		default: 'false',
		description: 'Disable interaction with the alert (e.g., prevent close button)'
	},
	{
		name: 'extend',
		type: 'Record<string, unknown>',
		default: 'undefined',
		description: 'Extra capabilities composed onto this Bond at construction.'
	},
	{
		name: 'factory',
		type: 'Factory<AlertBond>',
		default: 'undefined',
		description: 'Custom factory for the alert bond, enabling advanced behavioral customization'
	},
	{
		name: 'labels',
		type: 'Partial<AlertLabels> | undefined',
		default: 'undefined',
		description: 'Accessible-name overrides; a consumer `aria-label` on the part still wins.'
	},
	{
		name: 'onopenchange',
		type: 'StateChangeCallback<boolean, AlertBond> | undefined',
		default: 'undefined',
		description: 'Semantic callback; runs after the open state commits.'
	},
	{
		name: 'open',
		type: 'boolean',
		default: 'true',
		description:
			'Whether the alert is shown. `Alert.CloseButton` closes it, and a closed alert renders nothing. Supports two-way binding with `bind:open`.'
	},
	{
		name: 'presets',
		type: 'AlertPresets | undefined',
		default: 'undefined',
		description: 'Per-instance presentation overrides, one layer per part.'
	},
	renderPropsRow
];

export const alertContentProps: PropDefinition[] = [renderPropsRow];

export const alertTitleProps: PropDefinition[] = [renderPropsRow];

export const alertDescriptionProps: PropDefinition[] = [renderPropsRow];

export const alertIconProps: PropDefinition[] = [renderPropsRow];

export const alertActionsProps: PropDefinition[] = [renderPropsRow];

export const alertCloseButtonProps: PropDefinition[] = [renderPropsRow];
