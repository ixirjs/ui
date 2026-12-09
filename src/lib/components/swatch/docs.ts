const accessibilityFeatures = [
	'Decorative by default — add aria-label when the color carries meaning',
	'Checkerboard pattern communicates transparency visually',
	'Use sufficient contrast between swatch border and background'
];

export const metadata = {
	title: 'Swatch - IXIR UI',
	description: 'Color swatch tile for palette display and color picker UIs.',
	componentTitle: 'Swatch',
	componentDescription:
		'Displays a color value as a small preview square. Shows a checkerboard pattern for transparent or empty colors.',
	summary: 'Color swatch tile for palette display and color picker UIs',
	category: 'Display' as const,
	componentType: 'simple' as const,
	status: 'stable' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Swatch } from '@ixirjs/ui/components/swatch';",
	examples: {},
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{ file: 'basic.svelte', title: 'Basic', description: 'Pass any valid CSS color string.' },
	{
		file: 'transparent.svelte',
		title: 'Transparent & Empty',
		description: 'Checkerboard pattern shows when color is transparent or empty.'
	},
	{ file: 'sizes.svelte', title: 'Sizes', description: 'Control size via Tailwind classes.' },
	{
		file: 'radius.svelte',
		title: 'Radius',
		description: 'Any border-radius works — square, rounded, or circle.'
	},
	{
		file: 'color-control.svelte',
		title: 'With ColorControl',
		description:
			'Input.ColorSwatch sits inside Input.Root and reads the color value from the bond — no prop needed.'
	}
];
