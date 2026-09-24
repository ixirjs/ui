import { renderPropsRow, type PropDefinition } from '$docs/types';

export const listRootProps: PropDefinition[] = [
	{
		name: 'presets',
		type: 'ListPresets | undefined',
		default: 'undefined',
		description:
			"Per-instance presentation overrides for this list's parts. Read by each part at its init: a slot added later reaches parts mounted after it, not the ones already rendered."
	},
	renderPropsRow
];

export const listGroupProps: PropDefinition[] = [renderPropsRow];

export const listItemProps: PropDefinition[] = [renderPropsRow];

export const listTitleProps: PropDefinition[] = [renderPropsRow];

export const listDividerProps: PropDefinition[] = [
	{
		name: 'children',
		type: 'never',
		default: 'undefined',
		description: 'Content of this part.'
	},
	{
		name: 'transparent',
		type: 'boolean',
		default: 'false',
		description: 'Transparent'
	},
	{
		name: 'vertical',
		type: 'boolean',
		default: 'false',
		description: 'Vertical'
	},
	renderPropsRow
];
