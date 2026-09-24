import { renderPropsRow, type PropDefinition } from '$docs/types';

export const swatchProps: PropDefinition[] = [
	{
		name: 'color',
		type: 'string | undefined',
		default: 'undefined',
		description:
			'Any valid CSS color string. Empty string or missing value shows the checkerboard only.'
	},
	{
		name: 'labels',
		type: 'Partial<SwatchLabels> | undefined',
		default: 'undefined',
		description:
			"Overrides for the swatch's accessible name; missing keys keep their English default."
	},
	renderPropsRow
];
