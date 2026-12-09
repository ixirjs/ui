const useCases = [
	{
		title: 'Reusable cards',
		description: 'One component that lays out differently in a sidebar and a main column.'
	},
	{
		title: 'Dashboard widgets',
		description: 'Adapt to the panel each widget is dropped into, not to the window.'
	},
	{
		title: 'Measurement',
		description: 'Read `clientWidth` when a chart needs a pixel count CSS cannot provide.'
	}
];

export const metadata = {
	title: 'Container - IXIR UI',
	description: 'CSS container query context with bindable measured size.',
	componentTitle: 'Container',
	componentDescription:
		'Establishes a CSS containment context so descendants can respond to *its* width rather than the viewport, and binds the measured `clientWidth`/`clientHeight` back out for the cases CSS cannot express.',
	summary: 'CSS container query context with bindable measured size',
	category: 'Layout' as const,
	componentType: 'simple' as const,
	status: 'beta' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Container } from '@ixirjs/ui';",
	useCases,
	accessibility: [
		'Renders a plain element with no implicit role — semantics come from what you put inside',
		'Container queries adapt layout without a media query, so zoom and reflow behave correctly',
		'Prefer the CSS `@container` rule over the bound sizes; JS-driven layout can lag a resize'
	]
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{
		file: 'basic.svelte',
		title: 'Basic Container',
		description: 'One component that lays out differently in a sidebar and a main column.'
	}
];
