import { appCssCode, layoutCode } from './codes';

export const metadata = {
	title: 'Quick Start - IXIR UI',
	description: 'Get up and running with IXIR UI in minutes.',
	pageTitle: 'Quick Start',
	pageDescription:
		'Install the package, wire two files, render a Button — then see the compound pattern with a Dialog. No preset authoring required.',
	breadcrumbs: [{ label: 'Docs', href: '/docs' }, { label: 'Quick Start' }],
	requirements: [
		{
			requirement: 'Svelte 5',
			version: '^5.46.4',
			description: 'Ixir UI uses Svelte 5 runes and snippets'
		},
		{
			requirement: 'Tailwind CSS',
			version: '^4.0.0',
			description:
				'The documented styling setup uses Tailwind v4 CSS-first configuration and @source'
		},
		{
			requirement: 'Node.js',
			version: '>=18.0.0',
			description: 'Node.js 18 or higher for modern JavaScript features in SvelteKit apps'
		},
		{
			requirement: 'TypeScript',
			version: '>=5.0.0 (recommended)',
			description: 'Full TypeScript support with excellent type inference'
		}
	],
	// Application prerequisites only — contributing to the library is a different setup.
	devNote:
		'Application requirements are listed above. Contributing to @ixirjs/ui itself needs Node 20.19+ or 22.12+ and Bun 1.3.9 — see the repository README.',
	setupSteps: [
		{
			step: 1,
			title: 'Wire the root layout',
			description:
				"Import the package's stylesheet and install the starter theme with one setPreset(defaultPreset) call. setPreset in a layout scopes a theme to that subtree; installPreset installs a shared module-level theme — see Theming with presets.",
			filepath: 'src/routes/+layout.svelte',
			language: 'svelte',
			code: layoutCode
		},
		{
			step: 2,
			title: 'Point Tailwind at the library',
			description:
				'The @source directive lets Tailwind scan the utility classes the library ships with its presets. Design tokens are already loaded by root.css — override any of them in app.css.',
			filepath: 'src/app.css',
			language: 'css',
			code: appCssCode
		}
	],
	nextSteps: [
		{
			title: 'Browse Components',
			description: "Explore the component library and see what's available",
			link: '/docs/components'
		},
		{
			title: 'Theming with presets',
			description: 'Where every class name lives — extend defaultPreset or replace it',
			link: '/docs/preset'
		},
		{
			title: 'Styling Guide',
			description: 'Own every pixel: tokens, Tailwind utilities and the cn() helper',
			link: '/docs/styling'
		},
		{
			title: 'Accessibility',
			description: 'Keyboard navigation, ARIA roles, and focus management — built in',
			link: '/docs/accessibility'
		}
	]
};
