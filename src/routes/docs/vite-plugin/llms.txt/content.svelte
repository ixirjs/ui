<script lang="ts">
	import { FrontMatter } from '$docs/md/components';
	import { codeBlock, inlineCode, list } from '$docs/md/template';
	import type { Frontmatter } from '$docs/md/frontmatter';

	const frontmatter: Frontmatter = {
		id: 'vite-plugin',
		title: 'Vite Plugin: Static Parts and Fusion',
		category: 'advanced',
		depth: 'detailed',
		prerequisites: ['imports', 'composition'],
		related: ['extending', 'crafting']
	};
</script>

<FrontMatter {frontmatter} />

# Vite Plugin: Static Parts and Fusion The optional {inlineCode('ixir()')} plugin from
{inlineCode('@ixirjs/ui/vite')} rewrites call sites at build time. Without it, components compile and
render exactly as written. ## Install List it before {inlineCode('sveltekit()')} or
{inlineCode('svelte()')} — it must see the raw source:

{codeBlock(
	`// vite.config.ts
import { sveltekit } from '@sveltejs/kit/vite';
import { ixir } from '@ixirjs/ui/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [ixir(), sveltekit()]
});`,
	'typescript'
)}

## staticParts (on by default) A namespaced tag such as {inlineCode('<Card.Root>')} compiles to a dynamic
component with extra hydration anchors. The plugin rewrites it to a static call site. The DOM is unchanged;
about six hydration anchors per card go away. ## fuse (off by default) With
{inlineCode('ixir({ fuse: true })')}, a static unit of one family — for example a
{inlineCode('<Card.Root>')} subtree, a DataGrid row, an accordion item, a tree node, an input field or
a button — becomes one generated component. It calls the same recipes the shipped parts call, so behaviour,
ids and ARIA are the same. Card measured SSR −35%, mount −52% and heap −54%. Fusion is opt-in because
it changes server output: a fused Card root knows its title before it renders, so
{inlineCode('aria-labelledby')} is in the SSR HTML instead of arriving at hydration. Fused families (each
ships a {inlineCode('fuse.json')}): accordion-item, alert, badge, button, calendar, card,
collapsible, combobox, container, datagrid, divider, dropdown-menu, field, input, kbd, label, link,
list, popover, select, step, swatch, tab, toast, tree. ## What the plugin leaves alone It rewrites
only what it can prove. A unit stays as written when its tag does not resolve to an immutable
export, or when a part carries any of:

{list([
	'a spread ({...props});',
	'a directive, an attachment or a named snippet;',
	'a bind: the part manifest does not declare (Input.TextControl declares value);',
	'an {@const}.'
])}

## Options

{codeBlock(
	`ixir({
  include: /src\\/routes\\//,                  // plugin-wide scope (default: every .svelte file)
  staticParts: { exclude: /legacy\\// },        // true | false | { include, exclude }
  fuse: { families: ['card', 'datagrid'] },     // true | false | { include, exclude, families }
  debug: true                                   // or (note: IxirNote) => void
});`,
	'typescript'
)}

{inlineCode('debug')} reports every applied and skipped decision with its reason, as
{inlineCode(
	'[ixir] fuse skipped <Card.Root> src/routes/+page.svelte:12 — <Card.Title> uses SpreadAttribute'
)}. Exports: {inlineCode('ixir')}, {inlineCode('IxirOptions')}, {inlineCode('IxirScope')},
{inlineCode('IxirFuseOptions')}, {inlineCode('IxirNote')}. Make your own family fusable: see the
Extending guide.
