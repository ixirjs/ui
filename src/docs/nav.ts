// One nav manifest, read by the header, the docs sidebar, the ⌘K palette, the docs index and the
// footer. The component list is never written here — `registry` derives it from the filesystem.

import { byCategory, components } from '$docs/registry';

export interface NavItem {
	label: string;
	href: string;
	/** One-line blurb; shown in the palette and on the docs index. */
	summary?: string;
	/** Trailing label in the palette — a component's category. Absent where the group says it all. */
	meta?: string;
	/** Extra search terms — part names, synonyms, import paths. Never shown. */
	keywords?: string[];
}

export interface NavGroup {
	title: string;
	/** Shown under the group title in the sidebar. Absent for groups that need no framing. */
	note?: string;
	items: NavItem[];
}

/** The four header slots. The design's shape; these labels point at pages that exist. */
export const headerNav = [
	{ label: 'Guides', href: '/docs' },
	{ label: 'Components', href: '/docs/components' },
	{ label: 'Styling', href: '/docs/styling' },
	{ label: 'Accessibility', href: '/docs/accessibility' }
];

// Everyday words that point at a component whose page title does not contain them. Keyed by slug —
// a title-first rewrite could silently orphan an alias and nobody would notice.
const COMPONENT_SYNONYMS: Record<string, string[]> = {
	dialog: ['modal', 'modal dialog'],
	'popover-dialog': ['modal'],
	'context-menu': ['menu', 'right click', 'right-click'],
	'dropdown-menu': ['dropdown', 'menu'],
	select: ['pick', 'dropdown list'],
	combobox: ['searchable select', 'autocomplete', 'typeahead'],
	slider: ['range', 'range input'],
	switch: ['toggle'],
	checkbox: ['check'],
	radio: ['radio group', 'radios'],
	tooltip: ['hint', 'hover card'],
	popover: ['floating panel'],
	accordion: ['collapsible', 'disclosure'],
	collapsible: ['disclosure', 'expand', 'collapse'],
	tabs: ['tab panel', 'tablist'],
	toast: ['notification', 'snackbar', 'sonner'],
	progress: ['spinner', 'loading', 'loader'],
	form: ['field', 'validation', 'submit'],
	input: ['text field', 'textbox'],
	textarea: ['text field', 'multiline'],
	'date-picker': ['datepicker', 'date picker', 'calendar popover'],
	calendar: ['date'],
	avatar: ['profile picture', 'initials'],
	badge: ['pill', 'label', 'chip'],
	chip: ['tag', 'token'],
	scrollable: ['scroll', 'scrollbar', 'scroll area'],
	datagrid: ['data grid', 'table', 'datatable'],
	tree: ['tree view', 'file tree'],
	drawer: ['side panel', 'sheet'],
	sidebar: ['side nav'],
	stepper: ['wizard', 'steps', 'multi-step'],
	pagination: ['pager', 'pages'],
	swatch: ['color picker', 'colour'],
	'qr-code': ['qr', 'qrcode'],
	divider: ['separator', 'rule'],
	image: ['picture', 'img'],
	lazy: ['lazy load', 'defer'],
	link: ['anchor', 'href'],
	icon: ['svg', 'svg icon'],
	kbd: ['keyboard', 'shortcuts', 'hotkeys']
};

/**
 * A component item's search haystack: its parts' names (`Select.Root`), the trailing part name
 * (`Root`, `Content`, …), the import path, and any synonyms. Built once, at module scope, so the
 * palette and docs index search the same surface.
 */
function componentKeywords(entry: (typeof components)[number]): string[] {
	return [
		entry.slug,
		entry.category,
		...entry.parts,
		...entry.parts.map((part) => part.split('.').at(-1) ?? ''),
		entry.importCode,
		...(COMPONENT_SYNONYMS[entry.slug] ?? [])
	].filter(Boolean);
}

/** The sidebar, in reading order: start, then task recipes, then the why, then the catalog. */
export const navGroups: NavGroup[] = [
	{
		title: 'Get started',
		note: 'Follow these in order.',
		items: [
			{ label: 'Introduction', href: '/docs', summary: 'What the library is and is not' },
			{
				label: 'Quick start',
				href: '/docs/quick-start',
				summary: 'Install and render a first component'
			},
			{
				label: 'Migration guide',
				href: '/docs/migration',
				summary: 'Moving between released surfaces'
			}
		]
	},
	{
		title: 'Build',
		note: 'Task recipes for a working app.',
		items: [
			{
				label: 'Theming with presets',
				href: '/docs/preset',
				summary: 'Where every class name lives'
			},
			{ label: 'Styling', href: '/docs/styling', summary: 'Classes, variants and escape hatches' },
			{
				label: 'Extending & fusing',
				href: '/docs/extending',
				summary: 'Swap or share a Bond to tailor a family'
			}
		]
	},
	{
		title: 'Concepts',
		note: 'Why the library is shaped this way.',
		items: [
			{
				label: 'Bonds',
				href: '/docs/bonds',
				summary: 'Shared state between the parts of one component'
			},
			{
				label: 'Philosophy',
				href: '/docs/philosophy',
				summary: 'Why the library is shaped this way'
			},
			{
				label: 'Accessibility',
				href: '/docs/accessibility',
				summary: 'The contract every component keeps'
			}
		]
	},
	// The catalog is grouped by `COMPONENT_CATEGORIES` order, like `/docs/components` itself — a
	// task like "find the overlay" is answered by the group header, and each group carries its count
	// in the sidebar the way it does on the catalog page.
	...byCategory.map(({ category, components: groupComponents }) => ({
		title: category,
		items: groupComponents.map((entry) => ({
			label: entry.title,
			href: entry.href,
			summary: entry.summary,
			keywords: componentKeywords(entry)
		}))
	})),
	{
		title: 'Reference',
		items: [
			{
				label: 'All components',
				href: '/docs/components',
				summary: 'The full catalog, by category'
			},
			{
				label: 'llms.txt',
				href: '/docs/llms.txt',
				summary: 'Every page as clean Markdown, for agents'
			}
		]
	}
];

/**
 * Flat index — what the palette searches, and the page order prev/next follows. `group` is the
 * item's classification: it is the palette's section heading and the kind column on the docs index,
 * so no item restates a `kind` its group already knows.
 */
export const allNavItems = navGroups.flatMap((group) =>
	group.items.map((item) => ({ ...item, group: group.title }))
);

/** High-traffic destinations — the docs index's "Jump to" list and the 404 page. Keyed by href, so
 *  reordering a group cannot silently change which pages these are. */
export const quickLinks = [
	'/docs/quick-start',
	'/docs/preset',
	'/docs/bonds',
	'/docs/components',
	'/docs/llms.txt'
].flatMap((href) => allNavItems.filter((item) => item.href === href).slice(0, 1));

/** `true` when `pathname` is `href` or a page below it. Short prefixes never match a child. */
export function isActive(pathname: string, href: string): boolean {
	return pathname === href || (href.length > 5 && pathname.startsWith(href + '/'));
}
