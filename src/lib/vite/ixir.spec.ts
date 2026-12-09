import {
	cpSync,
	existsSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import { svelte, vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { compile } from 'svelte/compiler';
import { createServer } from 'vite';
import { afterAll, describe, expect, it } from 'vitest';
import { ixir, type IxirNote, type IxirOptions } from './index';
import { transform, type TransformOptions } from './transform';

const lib = resolvePath(dirname(fileURLToPath(import.meta.url)), '..');
const root = resolvePath(lib, '../..');

// Just enough of Vite's resolver: the `$ixirjs/ui` alias, relative paths, extension probing.
const resolve = async (source: string, importer: string) => {
	const base = source.startsWith('$ixirjs/ui/')
		? join(lib, source.slice('$ixirjs/ui/'.length))
		: source.startsWith('.')
			? resolvePath(dirname(importer), source)
			: null;
	if (!base) return null;
	for (const ext of ['', '.ts', '.js', '/index.ts', '/index.js']) {
		if (existsSync(base + ext) && statSync(base + ext).isFile()) return base + ext;
	}
	return null;
};

const dir = mkdtempSync(join(tmpdir(), 'ixir-plugin-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const file = (name: string, src: string) => (writeFileSync(join(dir, name), src), join(dir, name));
file('part.svelte', '<div></div>');
file('object.ts', `import Root from './part.svelte'; export const UI = { Root };`);
file('mutable.ts', `import Part from './part.svelte'; export let Root = Part;`);
file('ns.ts', `export * as UI from './parts';`);
file('parts.ts', `export { default as Root } from './part.svelte'; export let Loose = 1;`);
const here = join(dir, 'App.svelte');
const inLib = join(lib, 'App.svelte');

const STATIC: TransformOptions = { staticParts: true, fuse: false };
const FUSE: TransformOptions = { staticParts: true, fuse: {} };
const run = async (src: string, opts: TransformOptions, id = inLib) =>
	(await transform(src, id, resolve, opts))!;
const component = (importLine: string, body: string) =>
	`<script lang="ts">\n\t${importLine}\n\tlet { n } = $props();\n</script>\n\n${body}\n`;
const ssr = (code: string) => compile(code, { generate: 'server', filename: 'App.svelte' }).js.code;
const importCard = `import { Card } from '$ixirjs/ui/components/card';`;
const importGrid = `import { DataGrid } from '$ixirjs/ui/components/datagrid';`;
const cardBody = '<Card.Root><Card.Title>t</Card.Title></Card.Root>';

describe('staticParts', () => {
	it.each([
		['a namespace re-exported from the family barrel', importCard],
		[
			'the published barrel, two re-export hops further',
			`import { Card } from '$ixirjs/ui/public/components/card';`
		],
		[
			'a namespace import of the parts module',
			`import * as Card from '$ixirjs/ui/components/card/atoms';`
		]
	])('rewrites %s', async (_, line) => {
		const out = await run(component(line, cardBody), STATIC);
		expect(out.code).toContain('<Card$Root><Card$Title>t</Card$Title></Card$Root>');
		expect(out.code).toContain('const Card$Root = Card.Root; const Card$Title = Card.Title;');
		// The point of it: the server output is a direct call, with no dynamic-component branch.
		expect(ssr(out.code)).toContain('Card$Root($$renderer');
		expect(ssr(out.code)).not.toMatch(/if \(Card/);
	});

	it('picks an alias no declaration takes, past a `$`-suffixed one', async () => {
		const src = `<script lang="ts">\n\t${importCard}\n\tconst Card$Root = 1;\n\tconst Card$Root$ = 2;\n</script>\n\n<Card.Root/>\n`;
		const out = await run(src, STATIC);
		expect(out.code).toContain('<Card$Root$$/>');
	});

	it('follows a namespace re-exported from a local import', async () => {
		file('alias.ts', `import * as Parts from './parts'; export { Parts as UI };`);
		const out = await run(`<script>import { UI } from './alias';</script><UI.Root/>`, STATIC, here);
		expect(out.code).toContain('<UI$Root/>');
	});

	it.each([
		[
			'an object, which can be mutated',
			`<script>import { UI } from './object';</script><UI.Root/>`
		],
		['a let export', `<script>import * as M from './mutable';</script><M.Root/>`],
		['a missing member', `<script>import { UI } from './ns';</script><UI.Nope/>`],
		['a let member of a namespace', `<script>import { UI } from './ns';</script><UI.Loose/>`],
		['a default import', `<script>import UI from './object';</script><UI.Root/>`],
		['an unresolvable module', `<script>import { UI } from 'virtual:ui';</script><UI.Root/>`],
		[
			'a name the template shadows',
			`<script>import { UI } from './ns';</script>{#each xs as UI}<UI.Root/>{/each}`
		],
		[
			'a snippet parameter',
			`<script>import { UI } from './ns';</script>{#snippet s(UI)}<UI.Root/>{/snippet}`
		],
		[
			'a module import the instance script redeclares',
			`<script module>import { UI } from './ns';</script><script>let { UI } = $props();</script><UI.Root/>`
		]
	])('leaves %s alone, and says why', async (_, src) => {
		const out = await run(src, STATIC, here);
		expect(out.code).toBe(src);
		expect(out.notes).toEqual([
			expect.objectContaining({ applied: false, reason: expect.any(String) })
		]);
	});

	it('is off when switched off', async () => {
		const src = `<script>import { UI } from './ns';</script><UI.Root/>`;
		expect((await run(src, { staticParts: false, fuse: false }, here)).code).toBe(src);
	});

	it('creates an instance script when only a module script imports', async () => {
		const src = `<script module>import { UI } from './ns';</script><UI.Root/>`;
		const out = await run(src, STATIC, here);
		expect(out.code).toBe(
			`<script>const UI$Root = UI.Root;</script>\n${src.replace('UI.Root', 'UI$Root')}`
		);
		compile(out.code, { generate: 'client', filename: 'App.svelte' });
	});

	it('never takes an alias name the file already uses', async () => {
		const src = `<script>import { UI } from './ns'; const UI$Root = 1;</script><UI.Root/>`;
		expect((await run(src, STATIC, here)).code).toContain('const UI$Root$ = UI.Root;');
	});

	it('reports every file a decision read, so an edit to one re-transforms the caller', async () => {
		const out = await run(component(importCard, cardBody), FUSE);
		const deps = [...out.deps].map((d) => d.slice(lib.length + 1));
		expect(deps).toEqual(
			expect.arrayContaining([
				'components/card/index.ts',
				'components/card/atoms.ts',
				'components/card/fuse.json',
				'components/card/recipes.ts'
			])
		);
	});
});

describe('fuse', () => {
	const only = (out: { modules: Map<string, string> }) => [...out.modules.values()];

	it('turns a static Card subtree into one generated component that compiles on both sides', async () => {
		const body = `<Card.Root class={tint}><Card.Header><Card.Title>Title {n}</Card.Title></Card.Header><Card.Body>Body</Card.Body></Card.Root>`;
		const out = await run(component(importCard, body), FUSE);
		expect(out.code).toMatch(/<IxirFused\$0 e0=\{tint\} e1=\{n\} \/>/);
		expect(out.code).toMatch(
			/import IxirFused\$0 from "virtual:ixir-fused\/[\w-]+\/\w{12}\.svelte";/
		);
		// Every part was fused away, so no alias is left declared for it.
		expect(out.code).not.toContain('const Card$');
		const [module] = only(out);
		expect(module).toContain(
			'cardRoot(id, { disabled: u, clickable: u, onclick: u, onkeydown: u, factory: undefined }, () => ({ "class": e0 }), SEALED)'
		);
		expect(module).toContain('const n1 = cardHeader(none, n0.bond);');
		expect(module).toContain('<h3 {...n2.attrs}>Title {e1}</h3>');
		for (const generate of ['server', 'client'] as const) {
			compile(module!, { generate, filename: 'Fused.svelte' });
			compile(out.code, { generate, filename: 'App.svelte' });
		}
	});

	it('hands anything that is not a part, element or text to a call-site snippet', async () => {
		const body = `<Card.Root><Card.Body>{#if n}<b>{n}</b>{/if}<Button /></Card.Body></Card.Root>`;
		const out = await run(component(importCard, body), FUSE);
		expect(out.code).toContain('{#snippet ixirSnippet0()}{#if n}<b>{n}</b>{/if}{/snippet}');
		expect(out.code).toContain('{#snippet ixirSnippet1()}<Button />{/snippet}');
		const [module] = only(out);
		expect(module).toContain('const s0 = ixirSnippet0, s1 = ixirSnippet1;');
		expect(module).toContain('{@render s0()}{@render s1()}');
		// The point of the `const`: an identifier callee is a direct call, not a `$.snippet` block.
		const client = compile(module!, { generate: 'client', filename: 'Fused.svelte' });
		expect(client.js.code).not.toContain('$.snippet(');
		expect(client.warnings).toEqual([]);
		// A snippet may read the root's contexts, so the root publishes them.
		expect(module).toContain(', OPAQUE);');
	});

	it('fuses a root nested inside another, inside out', async () => {
		const body = `<Card.Root><Card.Body>{#if n}<Card.Root><Card.Title>inner</Card.Title></Card.Root>{/if}</Card.Body></Card.Root>`;
		const out = await run(component(importCard, body), FUSE);
		expect(out.modules.size).toBe(2);
		// The inner unit is fused first; the outer snippet carries its rewritten call site.
		expect(out.code).toContain('{#snippet ixirSnippet0()}{#if n}<IxirFused$0 />{/if}{/snippet}');
		expect(out.code).toMatch(/import IxirFused\$0 from .*; import IxirFused\$1 from/);
		expect(out.notes.filter((n) => n.applied && n.optimization === 'fuse')).toHaveLength(2);
	});

	it.each([
		['a spread', '<Card.Root {...rest}><Card.Title>t</Card.Title></Card.Root>', 'SpreadAttribute'],
		[
			'bind:this',
			'<Card.Root bind:this={r}><Card.Title>t</Card.Title></Card.Root>',
			'BindDirective'
		],
		[
			'a directive on a part',
			'<Card.Root><Card.Title use:act>t</Card.Title></Card.Root>',
			'UseDirective'
		],
		[
			'a children snippet',
			'<Card.Root>{#snippet children({ card })}x{/snippet}</Card.Root>',
			'snippet prop'
		]
	])('refuses a subtree with %s', async (_, body, reason) => {
		const out = await run(component(importCard, body), FUSE);
		expect(out.modules.size).toBe(0);
		expect(out.notes).toContainEqual(
			expect.objectContaining({
				optimization: 'fuse',
				applied: false,
				reason: expect.stringContaining(reason)
			})
		);
	});

	it('fuses a lone Button with no `$props.id()`, still dispatching through its leaf', async () => {
		// `"id": false`: a server `$props.id()` writes a hydration marker a button never needed.
		const body = `<Button class={n}>Go {n}</Button>`;
		const out = await run(
			component(`import { Button } from '$ixirjs/ui/components/button';`, body),
			FUSE
		);
		const [module] = only(out);
		expect(module).toContain("const id = '';");
		expect(module).not.toContain('$props.id()');
		expect(module).toContain('{@render n0e$leaf(n0e, c0, n0e$args)}');
		const server = compile(module!, { generate: 'server', filename: 'Fused.svelte' });
		expect(server.js.code).not.toContain('props_id');
	});

	it('keeps a fully static fused unit in runes mode', async () => {
		// No call-site expression and no `$props.id()`: without `$props()` the module has no rune.
		const out = await run(
			component(`import { Button } from '$ixirjs/ui/components/button';`, '<Button>Go</Button>'),
			FUSE
		);
		const [module] = only(out);
		const client = compile(module!, { generate: 'client', filename: 'Fused.svelte' });
		expect(client.metadata.runes).toBe(true);
		expect(client.warnings).toEqual([]);
	});

	it('honours fuse.families', async () => {
		const out = await run(component(importCard, cardBody), {
			staticParts: true,
			fuse: { families: new Set(['datagrid']) }
		});
		expect(out.modules.size).toBe(0);
		expect(out.notes).toContainEqual(
			expect.objectContaining({ reason: 'family "card" is not in fuse.families' })
		);
	});

	describe('DataGrid: the row is the unit, its cells claim in order', () => {
		const grid = (row: string) =>
			component(
				importGrid,
				`<DataGrid.Root><DataGrid.Body>{#each xs as x (x)}${row}{/each}</DataGrid.Body></DataGrid.Root>`
			);

		it('fuses a row and its cells, finding the manifest above their sub-folders', async () => {
			const out = await run(
				grid(
					'<DataGrid.Row value={x}><DataGrid.Cell>{x}</DataGrid.Cell><DataGrid.Cell>b</DataGrid.Cell></DataGrid.Row>'
				),
				FUSE
			);
			const [module] = only(out);
			expect(module).toContain(
				'datagridRow(id, { value: () => e0, data: u, rows: u, factory: undefined }, none, SEALED)'
			);
			expect(module).toContain('const n1 = datagridCell(none, n0.bond);');
			expect(module).toMatch(/import ".*datagrid\/row\/datagrid-row\.css";/);
			// Root and Body stay components; only the row inside the each was replaced. `x` is read
			// twice (`value={x}`, `{x}`) but is one prop.
			expect(out.code).toContain('{#each xs as x (x)}<IxirFused$0 e0={x} />{/each}');
			expect(module).toContain('<div {...n1.attrs}>{e0}</div>');
			compile(module!, { generate: 'client', filename: 'Fused.svelte' });
		});

		it('keeps an inert checkbox anywhere, and publishes the row contexts it reads', async () => {
			const out = await run(
				grid(
					'<DataGrid.Row value={x}><DataGrid.Cell><DataGrid.Checkbox /></DataGrid.Cell><DataGrid.Cell>{x}</DataGrid.Cell></DataGrid.Row>'
				),
				FUSE
			);
			expect(out.modules.size).toBe(1);
			expect(only(out)[0]).toContain(', OPAQUE);');
		});

		it('refuses a row where a snippet that could hold a cell comes before a fused cell', async () => {
			const out = await run(
				grid(
					'<DataGrid.Row value={x}>{#if x}<DataGrid.Cell>a</DataGrid.Cell>{/if}<DataGrid.Cell>b</DataGrid.Cell></DataGrid.Row>'
				),
				FUSE
			);
			expect(out.modules.size).toBe(0);
			expect(out.notes).toContainEqual(
				expect.objectContaining({ reason: expect.stringContaining('out of order') })
			);
		});

		it('allows the same snippet after the last fused cell, where init order is unchanged', async () => {
			const out = await run(
				grid(
					'<DataGrid.Row value={x}><DataGrid.Cell>b</DataGrid.Cell>{#if x}<DataGrid.Cell>a</DataGrid.Cell>{/if}</DataGrid.Row>'
				),
				FUSE
			);
			expect(out.modules.size).toBe(1);
		});
	});

	it("keeps a scoped importer's elements at the call site, where its CSS reaches them", async () => {
		const src =
			component(importCard, '<Card.Root><p class="special">hello</p></Card.Root>') +
			'\n<style>\n\t.special { color: red; }\n</style>\n';
		const out = await run(src, FUSE);
		const [module] = [...out.modules.values()];
		expect(module).toBeDefined();
		expect(module).not.toContain('special');
		const { warnings } = compile(out.code, { filename: 'App.svelte' });
		expect(warnings.map((w) => w.code)).not.toContain('css_unused_selector');
	});
});

describe('fuse: AccordionItem, a unit of dispatching parts', () => {
	const importItem = `import { AccordionItem } from '$ixirjs/ui/components/accordion/item';`;
	const only = (out: { modules: Map<string, string> }) => [...out.modules.values()];

	it('renders each dispatching part through its leaf, a direct call, with children as a local snippet', async () => {
		const body = `<AccordionItem.Root value={v}><AccordionItem.Header>H<AccordionItem.Indicator /></AccordionItem.Header><AccordionItem.Body>B</AccordionItem.Body></AccordionItem.Root>`;
		const [module] = only(await run(component(importItem, body), FUSE));
		expect(module).toContain('const { el: n0e, leaf: n0e$leaf, args: n0e$args } = n0;');
		expect(module).toContain('{@render n0e$leaf(n0e, c0, n0e$args)}');
		// No children: the shipped part's own default, imported from its module script.
		expect(module).toMatch(
			/import \{ defaultIndicator as f0 \} from ".*indicator-fallback\.svelte";/
		);
		expect(module).toContain('{@render n3$leaf(n3, f0, n3$args)}');
		// The body's gate, written as the shipped part writes it.
		expect(module).toContain('{@render (n4$open() ? g2 : undefined)?.()}');
		for (const generate of ['server', 'client'] as const) {
			compile(module!, { generate, filename: 'Fused.svelte' });
		}
	});

	it('says so when a manifest fallback names no export', async () => {
		const copy = join(dir, 'item');
		cpSync(join(lib, 'components/accordion/item'), copy, { recursive: true });
		const manifest = JSON.parse(readFileSync(join(copy, 'fuse.json'), 'utf8'));
		manifest.parts['accordion-item-indicator.svelte'].fallback = './indicator-fallback.svelte';
		writeFileSync(join(copy, 'fuse.json'), JSON.stringify(manifest));
		const body = `<AccordionItem.Root value={v}><AccordionItem.Header>H<AccordionItem.Indicator /></AccordionItem.Header></AccordionItem.Root>`;
		const out = await run(component(`import { AccordionItem } from './item';`, body), FUSE, here);
		expect(out.modules.size).toBe(0);
		expect(out.notes).toContainEqual(
			expect.objectContaining({
				reason: expect.stringMatching(
					/^fallback \.\/indicator-fallback\.svelte in .* names no export/
				)
			})
		);
	});

	it("keeps a gated body's call-site expressions in a call-site snippet, unread while closed", async () => {
		// A server render evaluates a component's props at the call: inlined, `{user.name}` would be
		// read (and throw) for a closed body the shipped part never renders.
		const body = `<AccordionItem.Root value={v}><AccordionItem.Header>H</AccordionItem.Header><AccordionItem.Body>{user.name}</AccordionItem.Body></AccordionItem.Root>`;
		const out = await run(component(importItem, body), FUSE);
		const [module] = only(out);
		expect(module).toContain('ixirSnippet0');
		expect(out.code).not.toMatch(/e\d+=\{user\.name\}/);
		expect(out.code).toContain('{#snippet ixirSnippet0()}{user.name}{/snippet}');
	});

	it('refuses a part inside a gated part, which unfused would not init while closed', async () => {
		const body = `<AccordionItem.Root value={v}><AccordionItem.Body><AccordionItem.Indicator /></AccordionItem.Body></AccordionItem.Root>`;
		const out = await run(component(importItem, body), FUSE);
		expect(out.modules.size).toBe(0);
		expect(out.notes).toContainEqual(
			expect.objectContaining({ reason: expect.stringContaining('renders conditionally') })
		);
	});
});

describe('fuse: Tree, a node whose body is lazy', () => {
	const importTree = `import { Tree } from '$ixirjs/ui/components/tree';`;
	it.each([
		['a literal open root inlines', '<Tree.Root open>', false],
		['any other root keeps it in a call-site snippet', '<Tree.Root open={o}>', true]
	])("a lazy body's call-site expression: %s", async (_, open, wrapped) => {
		const body = `${open}<Tree.Header>h</Tree.Header><Tree.Body>{n}</Tree.Body></Tree.Root>`;
		const out = await run(component(importTree, body), FUSE);
		const [module] = [...out.modules.values()];
		expect(module).toBeDefined();
		expect(module!.includes('ixirSnippet0')).toBe(wrapped);
	});

	it('refuses an eager tree body, which only the shipped part reads', async () => {
		const body = `<Tree.Root><Tree.Header>h</Tree.Header><Tree.Body eager>b</Tree.Body></Tree.Root>`;
		const out = await run(component(importTree, body), FUSE);
		expect(out.modules.size).toBe(0);
		expect(out.notes).toContainEqual(
			expect.objectContaining({ reason: expect.stringContaining('sets `eager`') })
		);
	});
});

describe('fuse against the built package', () => {
	// What a consumer installs: `dist/`, where svelte-package emitted `recipes.ts` as `recipes.js`
	// and copied `fuse.json` beside it. Built by `package:build` (`check:api`, `check:consumer`).
	const dist = join(root, 'dist/components/card/index.js');
	it.skipIf(!existsSync(dist))('resolves the manifest and its .js recipes from dist', async () => {
		const out = await run(
			component(`import { Card } from '../../dist/components/card/index.js';`, cardBody),
			FUSE
		);
		const [module] = [...out.modules.values()];
		expect(module).toContain(
			`from ${JSON.stringify(join(root, 'dist/components/card/recipes.js'))}`
		);
		expect(module).toContain(
			`import ${JSON.stringify(join(root, 'dist/components/card/card.css'))};`
		);
	});

	const item = join(root, 'dist/components/accordion/item/index.js');
	it.skipIf(!existsSync(item))(
		'resolves a dispatching family and its fallback from dist',
		async () => {
			const out = await run(
				component(
					`import { AccordionItem } from '../../dist/components/accordion/item/index.js';`,
					`<AccordionItem.Root><AccordionItem.Header>h<AccordionItem.Indicator /></AccordionItem.Header></AccordionItem.Root>`
				),
				FUSE
			);
			const [module] = [...out.modules.values()];
			const base = join(root, 'dist/components/accordion/item');
			expect(module).toContain(`from ${JSON.stringify(join(base, 'recipes.svelte.js'))}`);
			expect(module).toContain(
				`import { defaultIndicator as f0 } from ${JSON.stringify(join(base, 'indicator-fallback.svelte'))};`
			);
		}
	);
});

describe('fuse, end to end through Vite', () => {
	const aliases = [
		{ find: /^\$ixirjs\/ui\//, replacement: lib + '/' },
		{ find: /^\$app\/environment$/, replacement: join(lib, 'test/perf/app-environment.ts') }
	];
	const server = (options: IxirOptions) =>
		createServer({
			configFile: false,
			root,
			logLevel: 'silent',
			appType: 'custom',
			server: { middlewareMode: true, hmr: false, watch: null },
			optimizeDeps: { noDiscovery: true },
			resolve: { alias: aliases },
			plugins: [ixir(options), svelte({ preprocess: [vitePreprocess()] })]
		});
	const renderWith = async (
		options: IxirOptions,
		fixture: string,
		props: Record<string, unknown> = {}
	) => {
		const vite = await server(options);
		try {
			const { render } = await vite.ssrLoadModule('svelte/server');
			const { default: Fixture } = await vite.ssrLoadModule(join(lib, fixture));
			return render(Fixture, { props }).body as string;
		} finally {
			await vite.close();
		}
	};
	// Hydration comments are what fusion removes, and a fused Card root's `aria-labelledby` /
	// `aria-describedby` are what it adds on the server: the root knows its title and description
	// before it renders (unfused, they arrive on hydration). Everything else must be identical,
	// whitespace included.
	const normalise = (html: string) =>
		html.replace(/<!--[^]*?-->/g, '').replace(/ aria-(labelledby|describedby)="[^"]*"/g, '');
	const comments = (html: string) => html.match(/<!--/g)?.length ?? 0;

	it('renders a fused card like the unfused one, with fewer anchors and the SSR label', async () => {
		const notes: IxirNote[] = [];
		const fixture = 'test/vite-plugin/fuse-card.test.svelte';
		const plain = await renderWith({ staticParts: false }, fixture);
		const fused = await renderWith({ fuse: true, debug: (n) => notes.push(n) }, fixture);
		expect(normalise(fused)).toBe(normalise(plain));
		expect(comments(fused)).toBeLessThan(comments(plain));
		expect(fused).toMatch(/aria-labelledby="card-title-s1" aria-describedby="card-description-s1"/);
		expect(plain).not.toMatch(/aria-(labelledby|describedby)/);
		// The fixture's `<Button>` is a unit of its own; these are the card roots.
		const roots = notes.filter((n) => n.optimization === 'fuse' && n.tag !== 'Button');
		expect(roots.map((n) => n.applied)).toEqual([false, true, true]);
		expect(roots[0]!.reason).toContain('BindDirective');
	}, 60_000);

	it.each([
		[
			'the SSR fixture: hidden columns, explicit template',
			'test/components/datagrid/datagrid-ssr.test.svelte',
			{}
		],
		[
			'a selectable grid with a header',
			'test/components/datagrid/datagrid-aria.test.svelte',
			{ rows: ['a', 'b', 'c'], selectable: true }
		],
		[
			'checkbox rows with no header (the tab stop falls to the first cell)',
			'test/components/datagrid/datagrid-aria.test.svelte',
			{ rows: ['a', 'b'], checkbox: true, header: false }
		]
	])(
		'renders a fused DataGrid exactly like the unfused one: %s',
		async (_, fixture, props) => {
			const notes: IxirNote[] = [];
			const plain = await renderWith({ staticParts: false }, fixture, props);
			const fused = await renderWith({ fuse: true, debug: (n) => notes.push(n) }, fixture, props);
			expect(notes.some((n) => n.optimization === 'fuse' && n.applied)).toBe(true);
			expect(normalise(fused)).toBe(normalise(plain));
			expect(comments(fused)).toBeLessThan(comments(plain));
		},
		60_000
	);

	it.each([
		['every case, b open', 'test/vite-plugin/fuse-accordion.test.svelte', {}],
		[
			'every case, all open',
			'test/vite-plugin/fuse-accordion.test.svelte',
			{ values: ['a', 'b', 'c', 'li'] }
		],
		['the keyboard fixture', 'test/components/accordion/accordion-keyboard.test.svelte', {}],
		['the bench arm', 'test/perf/vs-shadcn/ixir-accordion.test.svelte', { n: 3 }]
	])(
		'renders fused AccordionItems exactly like unfused ones: %s',
		async (_, fixture, props) => {
			const notes: IxirNote[] = [];
			const plain = await renderWith({ staticParts: false }, fixture, props);
			const fused = await renderWith({ fuse: true, debug: (n) => notes.push(n) }, fixture, props);
			expect(notes.some((n) => n.optimization === 'fuse' && n.applied)).toBe(true);
			expect(normalise(fused)).toBe(normalise(plain));
			expect(comments(fused)).toBeLessThan(comments(plain));
			if (!fixture.includes('fuse-accordion')) return;
			// Inside out, so the last item is decided first: `bind:this` refused, the retagged one fused.
			const items = notes.filter((n) => n.optimization === 'fuse' && n.tag !== 'Button');
			expect(items.map((n) => n.applied)).toEqual([false, true, true]);
			expect(fused).toMatch(/<li [^>]*id="accordion-item-root/);
		},
		60_000
	);

	it.each([
		['every case, open', 'test/vite-plugin/fuse-tree.test.svelte', {}],
		['every case, closed', 'test/vite-plugin/fuse-tree.test.svelte', { open: false }],
		['the keyboard fixture', 'test/components/tree/tree-keyboard.test.svelte', {}],
		['the bench arm', 'test/perf/vs-shadcn/ixir-tree.test.svelte', { n: 3 }]
	])(
		'renders fused Tree nodes exactly like unfused ones: %s',
		async (_, fixture, props) => {
			const notes: IxirNote[] = [];
			const plain = await renderWith({ staticParts: false }, fixture, props);
			const fused = await renderWith({ fuse: true, debug: (n) => notes.push(n) }, fixture, props);
			// A fused node's body inits before its header renders, so the server already knows the
			// group the treeitem owns; unfused, `aria-owns`/`aria-controls` arrive on hydration.
			const ownless = (html: string) =>
				normalise(html).replace(/ aria-owns="[^"]*" aria-controls="[^"]*"/g, '');
			expect(notes.some((n) => n.optimization === 'fuse' && n.applied)).toBe(true);
			expect(ownless(fused)).toBe(ownless(plain));
			expect(comments(fused)).toBeLessThan(comments(plain));
			expect(fused).toMatch(/aria-owns="tree-body-s1" aria-controls="tree-body-s1"/);
			expect(plain).not.toMatch(/aria-owns/);
			if (!fixture.includes('fuse-tree')) return;
			const roots = notes.filter((n) => n.optimization === 'fuse');
			expect(roots.filter((n) => !n.applied).map((n) => n.reason)).toEqual([
				expect.stringContaining('BindDirective')
			]);
			// A closed root's subtree is deferred to its first open, so only the open case has one.
			if ('open' in props) expect(fused).not.toMatch(/Node a/);
			else expect(normalise(fused)).toMatch(/<span [^>]*>›<\/span>/);
		},
		60_000
	);

	it.each([
		['closed, before its data exists', {}],
		['open', { open: true, detail: { name: 'Ada' } }]
	])(
		'evaluates a fused tree body only once it renders: %s',
		async (_, props) => {
			const fixture = 'test/vite-plugin/fuse-tree-deferred.test.svelte';
			const notes: IxirNote[] = [];
			const plain = await renderWith({ staticParts: false }, fixture, props);
			const fused = await renderWith({ fuse: true, debug: (n) => notes.push(n) }, fixture, props);
			expect(notes.some((n) => n.optimization === 'fuse' && n.applied)).toBe(true);
			const ownless = (html: string) =>
				normalise(html).replace(/ aria-owns="[^"]*" aria-controls="[^"]*"/g, '');
			expect(ownless(fused)).toBe(ownless(plain));
		},
		60_000
	);

	it.each([
		['every case', 'test/vite-plugin/fuse-input.test.svelte', {}],
		['every case, another value', 'test/vite-plugin/fuse-input.test.svelte', { initial: 'grace' }],
		['the bench arm', 'test/perf/vs-shadcn/ixir-input.test.svelte', { n: 3 }]
	])(
		'renders fused Input fields exactly like unfused ones: %s',
		async (_, fixture, props) => {
			const notes: IxirNote[] = [];
			const plain = await renderWith({ staticParts: false }, fixture, props);
			const fused = await renderWith({ fuse: true, debug: (n) => notes.push(n) }, fixture, props);
			expect(notes.some((n) => n.optimization === 'fuse' && n.applied)).toBe(true);
			expect(normalise(fused)).toBe(normalise(plain));
			expect(comments(fused)).toBeLessThan(comments(plain));
			if (!fixture.includes('fuse-input')) return;
			// The fixture's own call sites: the color field's `<Swatch {...rest}>` refuses on its own.
			const roots = notes.filter((n) => n.optimization === 'fuse' && n.file.endsWith(fixture));
			expect(roots.filter((n) => !n.applied).map((n) => n.reason)).toEqual([
				expect.stringContaining('BindDirective')
			]);
		},
		60_000
	);

	it('regenerates a fused module requested before its caller, as after a restart', async () => {
		const caller = join(lib, 'test/vite-plugin/fuse-card.test.svelte');
		const code = readFileSync(caller, 'utf8');
		const [vid] = (await run(code, FUSE, caller)).modules.keys();
		const vite = await server({ fuse: true });
		try {
			// A fresh server has transformed nothing; the id alone must be enough to serve it.
			const mod = await vite.ssrLoadModule(vid!);
			expect(typeof mod.default).toBe('function');
		} finally {
			await vite.close();
		}
	}, 60_000);
});

describe('fuse.json manifests', () => {
	it.each([
		['card', 'components/card', 'recipes.ts'],
		['datagrid', 'components/datagrid', 'recipes.svelte.ts'],
		['accordion-item', 'components/accordion/item', 'recipes.svelte.ts'],
		['tree', 'components/tree', 'recipes.svelte.ts'],
		['input', 'components/input', 'recipes.svelte.ts'],
		['button', 'components/button', 'recipes.ts'],
		['alert', 'components/alert', 'recipes.svelte.ts'],
		['badge', 'components/badge', 'recipes.ts'],
		['kbd', 'components/kbd', 'recipes.ts'],
		['label', 'components/label', 'recipes.ts'],
		['divider', 'components/divider', 'recipes.ts'],
		['link', 'components/link', 'recipes.ts'],
		['swatch', 'components/swatch', 'recipes.svelte.ts'],
		['container', 'components/container', 'recipes.svelte.ts'],
		['list', 'components/list', 'recipes.ts'],
		['collapsible', 'components/collapsible', 'recipes.svelte.ts'],
		['step', 'components/stepper/step', 'recipes.ts'],
		['field', 'components/form/field', 'recipes.svelte.ts'],
		['calendar', 'components/calendar', 'recipes.svelte.ts'],
		['tab', 'components/tabs/tab', 'recipes.svelte.ts'],
		['toast', 'components/toast', 'recipes.svelte.ts'],
		['popover', 'components/popover', 'recipes.svelte.ts'],
		['dropdown-menu', 'components/dropdown-menu', 'recipes.svelte.ts'],
		['select', 'components/select', 'recipes.svelte.ts'],
		['combobox', 'components/combobox', 'recipes.svelte.ts']
	])('%s: every part calls its recipe and renders its tag or leaf', (_, family, recipesFile) => {
		const base = join(lib, family);
		const manifest = JSON.parse(readFileSync(join(base, 'fuse.json'), 'utf8'));
		const recipes = readFileSync(join(base, recipesFile), 'utf8');
		type Spec = {
			recipe: string;
			tag: string;
			dispatch?: boolean;
			element?: false;
			fallback?: string;
		};
		for (const [part, spec] of Object.entries<Spec>(manifest.parts)) {
			const source = readFileSync(join(base, part), 'utf8');
			expect(source, part).toContain(`${spec.recipe}`);
			expect(source, part).toMatch(
				spec.element === false
					? /\{@render children\?\.\(/
					: spec.dispatch
						? /\{@render (leaf|\(\w+\(\) \? leaf : undefined\)\?\.)\(el\b/
						: new RegExp(`<${spec.tag} \\{\\.\\.\\.el\\.attrs`)
			);
			if (spec.fallback) {
				const [file, name] = spec.fallback.split('#');
				expect(readFileSync(join(base, file!), 'utf8'), spec.fallback).toContain(
					`export { ${name} }`
				);
				expect(source, part).toContain(name);
			}
			expect(recipes, part).toMatch(new RegExp(`export (const|function) ${spec.recipe}\\b`));
		}
		for (const inert of manifest.inert ?? [])
			expect(existsSync(join(base, inert)), inert).toBe(true);
	});
});

describe('fuse: static single-root families', () => {
	const only = (out: { modules: Map<string, string> }) => [...out.modules.values()];
	const compiles = (module: string) => {
		for (const generate of ['server', 'client'] as const) {
			const out = compile(module, { generate, filename: 'Fused.svelte' });
			expect(out.warnings).toEqual([]);
			if (generate === 'server') expect(out.js.code).not.toContain('props_id');
		}
	};

	it.each([
		[
			'Badge',
			'badge',
			'<Badge class={n}>New {n}</Badge>',
			'<span {...n0.el.attrs}>New {e0}</span>'
		],
		['Kbd', 'kbd', '<Kbd>K</Kbd>', '<kbd {...n0.el.attrs}>K</kbd>']
	])('fuses a lone literal %s with no `$props.id()`', async (name, family, body, template) => {
		const out = await run(
			component(`import { ${name} } from '$ixirjs/ui/components/${family}';`, body),
			FUSE
		);
		const [module] = only(out);
		expect(module).toContain("const id = '';");
		expect(module).toContain(template);
		compiles(module!);
	});

	it.each([
		[
			'Label',
			'label',
			'<Label for="x" class={n}>Name</Label>',
			'labelRoot(id, { for: () => "x", as: u, base: u }'
		],
		[
			'Divider',
			'divider',
			'<Divider vertical />',
			'dividerRoot(id, { as: u, base: u, vertical: () => true, transparent: u }'
		]
	])('fuses a lone dispatching %s through its leaf', async (name, family, body, call) => {
		const out = await run(
			component(`import { ${name} } from '$ixirjs/ui/components/${family}';`, body),
			FUSE
		);
		const [module] = only(out);
		expect(module).toContain(call);
		expect(module).toMatch(/\{@render n0e\$leaf\(n0e, (c0|undefined), n0e\$args\)\}/);
		compiles(module!);
	});

	it('does not fuse Shortcut, which renders its own keys without children', async () => {
		const out = await run(
			component(
				`import { Shortcut } from '$ixirjs/ui/components/kbd';`,
				"<Shortcut keys={['K']} />"
			),
			FUSE
		);
		expect(out.modules.size).toBe(0);
	});
});

describe('fuse: Alert, a root gated on open', () => {
	const importAlert = `import { Alert } from '$ixirjs/ui/components/alert';`;

	it('fuses the root alone behind its open gate; every other part stays a call-site component', async () => {
		const body = `<Alert.Root open={o}><Alert.Title>T {n}</Alert.Title><Alert.CloseButton /></Alert.Root>`;
		const out = await run(component(importAlert, body), FUSE);
		const [module] = [...out.modules.values()];
		expect(module).toContain(
			'const { el: n0e, leaf: n0e$leaf, args: n0e$args, open: n0e$open } = n0;'
		);
		expect(module).toMatch(/\{@render \(n0e\$open\(\) \? g\d : undefined\)\?\.\(\)\}/);
		// The parts render from the call site, under the root's shared context.
		expect(out.code).toContain('<Alert$Title>T {n}</Alert$Title>');
		expect(module).toContain(', OPAQUE);');
		expect(module).toMatch(/import ".*alert\.css";/);
		for (const generate of ['server', 'client'] as const) {
			expect(compile(module!, { generate, filename: 'Fused.svelte' }).warnings).toEqual([]);
		}
	});

	it('refuses `bind:open`, which the shipped root owns', async () => {
		const out = await run(component(importAlert, '<Alert.Root bind:open={o}>x</Alert.Root>'), FUSE);
		expect(out.modules.size).toBe(0);
		expect(out.notes).toContainEqual(
			expect.objectContaining({ reason: expect.stringContaining('BindDirective') })
		);
	});
});

describe('fuse, end to end: static single-root families', () => {
	const fixture = 'test/vite-plugin/fuse-static.test.svelte';
	const renderWith = async (options: IxirOptions, props: Record<string, unknown>) => {
		const vite = await createServer({
			configFile: false,
			root,
			logLevel: 'silent',
			appType: 'custom',
			server: { middlewareMode: true, hmr: false, watch: null },
			optimizeDeps: { noDiscovery: true },
			resolve: {
				alias: [
					{ find: /^\$ixirjs\/ui\//, replacement: lib + '/' },
					{ find: /^\$app\/environment$/, replacement: join(lib, 'test/perf/app-environment.ts') }
				]
			},
			plugins: [ixir(options), svelte({ preprocess: [vitePreprocess()] })]
		});
		try {
			const { render } = await vite.ssrLoadModule('svelte/server');
			const { default: Fixture } = await vite.ssrLoadModule(join(lib, fixture));
			return render(Fixture, { props }).body as string;
		} finally {
			await vite.close();
		}
	};
	const normalise = (html: string) => html.replace(/<!--[^]*?-->/g, '');

	it.each([
		['open', {}],
		['closed', { open: false }]
	])(
		'renders Alert, Badge, Kbd, Label and Divider fused exactly like unfused: %s',
		async (_, props) => {
			const notes: IxirNote[] = [];
			const plain = await renderWith({ staticParts: false }, props);
			const fused = await renderWith({ fuse: true, debug: (n) => notes.push(n) }, props);
			const applied = notes.filter(
				(n) => n.optimization === 'fuse' && n.applied && n.file.endsWith(fixture)
			);
			expect(applied.map((n) => n.tag).sort()).toEqual(
				['Alert.Root', 'Badge', 'Divider', 'Divider', 'Kbd', 'Label'].sort()
			);
			expect(normalise(fused)).toBe(normalise(plain));
			expect(fused.includes('Saved 1')).toBe(!('open' in props));
		},
		60_000
	);
});

describe('fuse: Link, Swatch and Container, lone leaves', () => {
	const only = (out: { modules: Map<string, string> }) => [...out.modules.values()];
	const compiles = (module: string) => {
		for (const generate of ['server', 'client'] as const) {
			expect(compile(module, { generate, filename: 'Fused.svelte' }).warnings).toEqual([]);
		}
	};

	it('fuses a Link through its leaf, with no `$props.id()`', async () => {
		const out = await run(
			component(
				`import { Link } from '$ixirjs/ui/components/link';`,
				'<Link href="/a">Go {n}</Link>'
			),
			FUSE
		);
		const [module] = only(out);
		expect(module).toContain("const id = '';");
		expect(module).toContain('linkRoot(id, { as: u, base: u }, r0, SEALED)');
		expect(module).toContain('{@render n0e$leaf(n0e, c0, n0e$args)}');
		compiles(module!);
	});

	it("fuses a Swatch onto the shipped part's exported body, read through `args`", async () => {
		const out = await run(
			component(`import { Swatch } from '$ixirjs/ui/components/swatch';`, '<Swatch color={n} />'),
			FUSE
		);
		const [module] = only(out);
		expect(module).toMatch(/import \{ swatchBody as f0 \} from ".*\/swatch\/swatch\.svelte";/);
		expect(module).toContain('swatchRoot(id, { color: () => e0, labels: u }, none, SEALED)');
		expect(module).toContain('{@render n0e$leaf(n0e, f0, n0e$args)}');
		compiles(module!);
	});

	it('fuses a Container with plain children into a literal div, and refuses a bound one', async () => {
		const importContainer = `import { Container } from '$ixirjs/ui/components/container';`;
		const out = await run(
			component(importContainer, '<Container name="side">x {n}</Container>'),
			FUSE
		);
		const [module] = only(out);
		expect(module).toContain('<div {...n0.el.attrs}>x {e0}</div>');
		compiles(module!);
		const bound = await run(
			component(importContainer, '<Container bind:clientWidth={n}>x</Container>'),
			FUSE
		);
		expect(bound.modules.size).toBe(0);
		expect(bound.notes).toContainEqual(
			expect.objectContaining({ reason: expect.stringContaining('BindDirective') })
		);
	});

	it.each([[{}], [{ color: '' }]])(
		'renders fused leaves exactly like unfused ones: %o',
		async (props) => {
			const aliases = [
				{ find: /^\$ixirjs\/ui\//, replacement: lib + '/' },
				{ find: /^\$app\/environment$/, replacement: join(lib, 'test/perf/app-environment.ts') }
			];
			const renderWith = async (options: IxirOptions, notes: IxirNote[] = []) => {
				const vite = await createServer({
					configFile: false,
					root,
					logLevel: 'silent',
					appType: 'custom',
					server: { middlewareMode: true, hmr: false, watch: null },
					optimizeDeps: { noDiscovery: true },
					resolve: { alias: aliases },
					plugins: [
						ixir({ ...options, debug: (n) => notes.push(n) }),
						svelte({ preprocess: [vitePreprocess()] })
					]
				});
				try {
					const { render } = await vite.ssrLoadModule('svelte/server');
					const { default: Fixture } = await vite.ssrLoadModule(
						join(lib, 'test/vite-plugin/fuse-leaves.test.svelte')
					);
					return render(Fixture, { props }).body as string;
				} finally {
					await vite.close();
				}
			};
			const notes: IxirNote[] = [];
			const plain = await renderWith({ staticParts: false });
			const fused = await renderWith({ fuse: true }, notes);
			const strip = (html: string) => html.replace(/<!--[^]*?-->/g, '');
			expect(strip(fused)).toBe(strip(plain));
			expect(fused.match(/<!--/g)?.length ?? 0).toBeLessThan(plain.match(/<!--/g)?.length ?? 0);
			const fuse = notes.filter((n) => n.optimization === 'fuse');
			expect(fuse.filter((n) => n.applied)).toHaveLength(6);
			expect(fuse.filter((n) => !n.applied).map((n) => n.reason)).toEqual([
				expect.stringContaining('BindDirective')
			]);
		},
		60_000
	);
});

describe('fuse: List, a unit of dispatching polymorphic parts', () => {
	const importList = `import { List } from '$ixirjs/ui/components/list';`;
	const only = (out: { modules: Map<string, string> }) => [...out.modules.values()];

	it('fuses root, group, title, item and divider, each through its leaf, with no `$props.id()`', async () => {
		const body = `<List.Root presets={p}><List.Group><List.Title>T</List.Title><List.Item as="div">{n}</List.Item><List.Divider vertical /></List.Group></List.Root>`;
		const out = await run(component(importList, body), FUSE);
		const [module] = only(out);
		expect(out.modules.size).toBe(1);
		expect(module).toContain("const id = '';");
		expect(module).not.toContain('$props.id()');
		// The root shares its presets whatever the unit holds: every part could mount a consumer `base`.
		expect(module).toContain('const { el: n0e, leaf: n0e$leaf, args: n0e$args } = n0;');
		expect(module).toContain('listItem(r0, n0.bond)');
		// The divider has no children: it renders its leaf with none, as the shipped part does.
		expect(module).toMatch(/\{@render (n\d+)\$leaf\(\1, undefined, \1\$args\)\}/);
		for (const generate of ['server', 'client'] as const) {
			const { warnings } = compile(module!, { generate, filename: 'Fused.svelte' });
			expect(warnings).toEqual([]);
		}
	});
});

describe('fuse: Collapsible, dispatching header and indicator over a lazy body', () => {
	const importCollapsible = `import { Collapsible } from '$ixirjs/ui/components/collapsible';`;
	const only = (out: { modules: Map<string, string> }) => [...out.modules.values()];

	it('fuses the unit, the indicator falling back to the shipped arrow, the body gated on live()', async () => {
		const body = `<Collapsible.Root value={v}><Collapsible.Header>H<Collapsible.Indicator /></Collapsible.Header><Collapsible.Body>B</Collapsible.Body></Collapsible.Root>`;
		const out = await run(component(importCollapsible, body), FUSE);
		const [module] = only(out);
		expect(module).toContain(
			'collapsibleRoot(id, { open: u, value: () => e0, data: u, disabled: u, presets: u, onopenchange: u, factory: undefined }, none, SEALED)'
		);
		expect(module).toContain('{@render n1$leaf(n1, c0, n1$args)}');
		expect(module).toMatch(
			/import \{ defaultIndicator as f0 \} from ".*collapsible\/indicator-fallback\.svelte";/
		);
		expect(module).toContain('{@render n2$leaf(n2, f0, n2$args)}');
		expect(module).toContain('const { el: n3, live: n3$live } = collapsibleBody(none, n0.bond);');
		expect(module).toContain('<div {...n3.attrs}>{@render n3$body()}</div>');
		for (const generate of ['server', 'client'] as const) {
			expect(compile(module!, { generate, filename: 'Fused.svelte' }).warnings).toEqual([]);
			expect(compile(out.code, { generate, filename: 'App.svelte' }).warnings).toEqual([]);
		}
	});

	it("keeps a closed body's call-site expressions in a call-site snippet, unread until open", async () => {
		const body = `<Collapsible.Root><Collapsible.Body>{user.name}</Collapsible.Body></Collapsible.Root>`;
		const out = await run(component(importCollapsible, body), FUSE);
		expect(only(out)[0]).toContain('ixirSnippet0');
		expect(out.code).toContain('{#snippet ixirSnippet0()}{user.name}{/snippet}');
	});

	it.each([
		['`bind:open`, which the shipped root owns', '<Collapsible.Root bind:open>', 'BindDirective'],
		['an eager body, which only the shipped part reads', '<Collapsible.Root>', 'sets `eager`']
	])('refuses %s', async (_, open, reason) => {
		const eager = reason.includes('eager') ? ' eager' : '';
		const body = `${open}<Collapsible.Body${eager}>b</Collapsible.Body></Collapsible.Root>`;
		const out = await run(component(importCollapsible, body), FUSE);
		expect(out.modules.size).toBe(0);
		expect(out.notes).toContainEqual(
			expect.objectContaining({ reason: expect.stringContaining(reason) })
		);
	});
});

describe('fuse: Step, a renderless root over dispatching parts', () => {
	const importStep = `import { Step } from '$ixirjs/ui/components/stepper';`;
	const only = (out: { modules: Map<string, string> }) => [...out.modules.values()];

	it('fuses the step, its root rendering the children through the passthrough leaf', async () => {
		const body = `<Step.Root index={i}><Step.Header><Step.Indicator /><Step.Title>T {i}</Step.Title><Step.Description>D</Step.Description><Step.Separator /></Step.Header><Step.Body>B</Step.Body></Step.Root>`;
		const out = await run(component(importStep, body), FUSE);
		const [module] = only(out);
		expect(module).toContain(
			'stepRoot(id, { index: () => e0, disabled: u, completed: u, optional: u, factory: undefined }, none, OPAQUE)'
		);
		expect(module).toContain('{@render n0e$leaf(n0e, c0, n0e$args)}');
		expect(module).toMatch(
			/import \{ defaultIndicator as f0 \} from ".*stepper\/step\/snippets\.svelte";/
		);
		expect(module).toContain('{@render n3$leaf(n3, f0, n3$args)}');
		// Step.Body is no part: it renders nothing, so it stays a call-site snippet.
		expect(out.code).toContain('{#snippet ixirSnippet0()}<Step$Body>B</Step$Body>{/snippet}');
		for (const generate of ['server', 'client'] as const) {
			expect(compile(module!, { generate, filename: 'Fused.svelte' }).warnings).toEqual([]);
			expect(compile(out.code, { generate, filename: 'App.svelte' }).warnings).toEqual([]);
		}
	});
});

describe('fuse: Field', () => {
	const aliases = [
		{ find: /^\$ixirjs\/ui\//, replacement: lib + '/' },
		{ find: /^\$app\/environment$/, replacement: join(lib, 'test/perf/app-environment.ts') }
	];
	const renderWith = async (options: IxirOptions, fixture: string) => {
		const vite = await createServer({
			configFile: false,
			root,
			logLevel: 'silent',
			appType: 'custom',
			server: { middlewareMode: true, hmr: false, watch: null },
			optimizeDeps: { noDiscovery: true },
			resolve: { alias: aliases },
			plugins: [ixir(options), svelte({ preprocess: [vitePreprocess()] })]
		});
		try {
			const { render } = await vite.ssrLoadModule('svelte/server');
			const { default: Fixture } = await vite.ssrLoadModule(join(lib, fixture));
			return render(Fixture, {}).body as string;
		} finally {
			await vite.close();
		}
	};
	const comments = (html: string) => html.match(/<!--/g)?.length ?? 0;
	// Every Field part dispatches, and a dispatching part resolves its element when its recipe binds
	// the leaf: fused or not, the root's `aria-labelledby` and the label's `for` arrive on hydration.
	// So only hydration comments may differ, whitespace included.
	const normalise = (html: string) => html.replace(/<!--[^]*?-->/g, '');

	it('fuses a representative field and its generated module compiles cleanly', async () => {
		const src = component(
			`import { Field } from '$ixirjs/ui/components/form';\n\timport { Input as I } from '$ixirjs/ui/components/input';`,
			`<Field.Root name="a" required><Field.Label>A {n}</Field.Label><Field.Control base={I.TextControl} bind:value={n} /><Field.HelperText>h</Field.HelperText><Field.Error /></Field.Root>`
		);
		const out = await run(src, FUSE);
		const [module] = [...out.modules.values()];
		expect(out.notes.find((n) => n.tag === 'Field.Root')?.applied).toBe(true);
		expect(module).toContain('fieldRoot(id, {');
		expect(module).toMatch(/fieldControl\(.*, n0\.bond, \{ value: \[e\d+, e\d+\] \}\)/);
		expect(module).toMatch(/import \{ defaultMessage as f0 \} from .*error-fallback\.svelte/);
		expect(module).toMatch(/\{@render \(n\d+\$open\(\) \? g\d+ : undefined\)\?\.\(\)\}/);
		for (const generate of ['server', 'client'] as const) {
			const { warnings } = compile(module!, { generate, filename: 'Fused.svelte' });
			expect(warnings).toEqual([]);
		}
	});

	it('renders fused fields exactly like unfused ones', async () => {
		const fixture = 'test/vite-plugin/fuse-field.test.svelte';
		const notes: IxirNote[] = [];
		const plain = await renderWith({ staticParts: false }, fixture);
		const fused = await renderWith({ fuse: true, debug: (n) => notes.push(n) }, fixture);
		expect(normalise(fused)).toBe(normalise(plain));
		expect(comments(fused)).toBeLessThan(comments(plain));
		expect(fused).toMatch(/Bad email/);
		expect(fused).toMatch(/Phone is wrong/);
		const roots = notes.filter((n) => n.optimization === 'fuse' && n.tag === 'Field.Root');
		expect(roots.map((n) => n.applied)).toEqual([false, true, true, true, true, true]);
		expect(roots[0]!.reason).toContain('BindDirective');
	}, 60_000);
});

describe('fuse: Calendar, one day is the unit', () => {
	const importCalendar = `import { Calendar } from '$ixirjs/ui/components/calendar';`;
	const only = (out: { modules: Map<string, string> }) => [...out.modules.values()];

	it.each([
		[
			'the default cell, its fallback',
			'<Calendar.Day day={d} />',
			'{@render n0e$leaf(n0e, f0, n0e$args)}'
		],
		[
			'a retagged day with its own children and handler',
			'<Calendar.Day day={d} as="div" onclick={go}>x {n}</Calendar.Day>',
			'{@render n0e$leaf(n0e, c0, n0e$args)}'
		]
	])('fuses %s, compiling on both sides without warnings', async (_, body, render) => {
		const out = await run(component(importCalendar, body), FUSE);
		const [module] = only(out);
		expect(module).toBeDefined();
		// No `$props.id()`: a day derives its id from the calendar's.
		expect(module).toContain("const id = '';");
		expect(module).toMatch(/calendarDay\(id, \{ day: \(\) => e0, as: /);
		expect(module).toContain(render);
		if (render.includes('f0')) {
			expect(module).toMatch(/import \{ defaultDay as f0 \} from ".*calendar-day\.svelte";/);
		}
		for (const generate of ['server', 'client'] as const) {
			expect(compile(module!, { generate, filename: 'Fused.svelte' }).warnings).toEqual([]);
			compile(out.code, { generate, filename: 'App.svelte' });
		}
	});

	it.each([['single'], ['range']])(
		'renders fused days exactly like unfused ones: %s',
		async (type) => {
			const vite = (options: IxirOptions) =>
				createServer({
					configFile: false,
					root,
					logLevel: 'silent',
					appType: 'custom',
					server: { middlewareMode: true, hmr: false, watch: null },
					optimizeDeps: { noDiscovery: true },
					resolve: {
						alias: [
							{ find: /^\$ixirjs\/ui\//, replacement: lib + '/' },
							{
								find: /^\$app\/environment$/,
								replacement: join(lib, 'test/perf/app-environment.ts')
							}
						]
					},
					plugins: [ixir(options), svelte({ preprocess: [vitePreprocess()] })]
				});
			const renderWith = async (options: IxirOptions) => {
				const server = await vite(options);
				try {
					const { render } = await server.ssrLoadModule('svelte/server');
					const fixture = join(lib, 'test/vite-plugin/fuse-calendar.test.svelte');
					const { default: Fixture } = await server.ssrLoadModule(fixture);
					return render(Fixture, { props: { type } }).body as string;
				} finally {
					await server.close();
				}
			};
			const notes: IxirNote[] = [];
			const plain = await renderWith({ staticParts: false });
			const fused = await renderWith({ fuse: true, debug: (n) => notes.push(n) });
			const days = notes.filter((n) => n.optimization === 'fuse' && n.tag.endsWith('Day'));
			// Both consumer days and the body's own default day.
			expect(days.filter((n) => n.applied).length).toBeGreaterThanOrEqual(3);
			const strip = (html: string) => html.replace(/<!--[^]*?-->/g, '');
			expect(strip(fused)).toBe(strip(plain));
			const count = (html: string) => html.match(/<!--/g)?.length ?? 0;
			expect(count(fused)).toBeLessThan(count(plain));
		},
		60_000
	);
});

describe('fuse: Tab, a unit whose root owns no element', () => {
	const importTabs = `import { Tab, Tabs } from '$ixirjs/ui/components/tabs';`;
	const only = (out: { modules: Map<string, string> }) => [...out.modules.values()];

	it('fuses each tab, its root dispatching through the children-only leaf, and keeps Tab.Body a call-site snippet', async () => {
		const body = `<Tabs.Root value="a"><Tabs.Header>{#each items as t (t)}<Tab.Root value={t}><Tab.Header>{t}</Tab.Header><Tab.Description>d</Tab.Description><Tab.Body>panel {t}</Tab.Body></Tab.Root>{/each}</Tabs.Header><Tabs.Body><Tabs.Content /></Tabs.Body></Tabs.Root>`;
		const out = await run(component(importTabs, body), FUSE);
		// The tab is the unit; the Tabs root, its header, body and content stay what they were.
		expect(out.modules.size).toBe(1);
		expect(out.code).toContain('{#snippet ixirSnippet0()}<Tab$Body>panel {t}</Tab$Body>{/snippet}');
		const [module] = only(out);
		expect(module).toContain(
			'tabRoot(id, { value: () => e0, disabled: u, data: u, presets: u, factory: undefined }, none, OPAQUE)'
		);
		expect(module).toContain('{@render n0e$leaf(n0e, c0, n0e$args)}');
		expect(module).toContain('= tabHeader(none, n0.bond);');
		expect(module).toContain('= tabDescription(none, n0.bond);');
		for (const generate of ['server', 'client'] as const) {
			const result = compile(module!, { generate, filename: 'Fused.svelte' });
			expect(result.warnings).toEqual([]);
			compile(out.code, { generate, filename: 'App.svelte' });
		}
	});

	it('refuses a tab whose children read the snippet argument', async () => {
		const body = `<Tab.Root value="a">{#snippet children({ tab })}<Tab.Header>{tab.value}</Tab.Header>{/snippet}</Tab.Root>`;
		const out = await run(component(importTabs, body), FUSE);
		expect(out.modules.size).toBe(0);
	});
});

describe('fuse: Toast, a dispatching unit whose root overrides an unbound `open`', () => {
	const importToast = `import { Toast } from '$ixirjs/ui/components/toast';`;
	const only = (out: { modules: Map<string, string> }) => [...out.modules.values()];

	it('fuses root, title, description and close, the close through its default icon', async () => {
		const body = `<Toast.Root open politeness="off" {onopenchange}><Toast.Title as="h4">T {n}</Toast.Title><Toast.Description>D</Toast.Description><Toast.Close onclick={press} /></Toast.Root>`;
		const out = await run(component(importToast, body), FUSE);
		const [module] = only(out);
		// No `write`: the recipe keeps the override itself.
		expect(module).toMatch(/toastRoot\(id, \{ open: \(\) => true, .*factory: undefined \}/);
		expect(module).not.toContain('write');
		expect(module).toContain('{@render n0e$leaf(n0e, c0, n0e$args)}');
		expect(module).toContain('const r0 = () => ({ "as": "h4" });');
		expect(module).toContain('toastTitle(r0, n0.bond)');
		expect(module).toContain('toastDescription(none, n0.bond)');
		// The consumer's handler reaches the recipe in `rest`; the recipe calls it and keeps it from the Kernel.
		expect(module).toMatch(/toastClose\(\(\) => \(\{ "onclick": e\d+ \}\), n0\.bond\)/);
		expect(module).toMatch(/import \{ defaultClose as f0 \} from ".*close-fallback\.svelte";/);
		expect(module).toMatch(/\{@render n\d+\$leaf\(n\d+, f0, n\d+\$args\)\}/);
		expect(out.code).not.toContain('Toast$Close');
		for (const generate of ['server', 'client'] as const) {
			const compiled = compile(module!, { generate, filename: 'Fused.svelte' });
			expect(compiled.warnings).toEqual([]);
			compile(out.code, { generate, filename: 'App.svelte' });
		}
	});

	it('refuses `bind:open`', async () => {
		const body = `<Toast.Root bind:open={o}><Toast.Title>T</Toast.Title></Toast.Root>`;
		const out = await run(component(importToast, body), FUSE);
		expect(out.modules.size).toBe(0);
		expect(out.notes).toContainEqual(
			expect.objectContaining({ reason: expect.stringContaining('BindDirective') })
		);
	});

	it('renders fused toasts like unfused ones through Vite', async () => {
		const server = (options: IxirOptions) =>
			createServer({
				configFile: false,
				root,
				logLevel: 'silent',
				appType: 'custom',
				server: { middlewareMode: true, hmr: false, watch: null },
				optimizeDeps: { noDiscovery: true },
				resolve: {
					alias: [
						{ find: /^\$ixirjs\/ui\//, replacement: lib + '/' },
						{ find: /^\$app\/environment$/, replacement: join(lib, 'test/perf/app-environment.ts') }
					]
				},
				plugins: [ixir(options), svelte({ preprocess: [vitePreprocess()] })]
			});
		const renderWith = async (options: IxirOptions) => {
			const vite = await server(options);
			try {
				const { render } = await vite.ssrLoadModule('svelte/server');
				const { default: Fixture } = await vite.ssrLoadModule(
					join(lib, 'test/vite-plugin/fuse-toast.test.svelte')
				);
				return render(Fixture).body as string;
			} finally {
				await vite.close();
			}
		};
		const notes: IxirNote[] = [];
		const plain = await renderWith({ staticParts: false });
		const fused = await renderWith({ fuse: true, debug: (n) => notes.push(n) });
		// As for Card: a fused root knows its title and description on the server.
		const normalise = (html: string) =>
			html.replace(/<!--[^]*?-->/g, '').replace(/ aria-(labelledby|describedby)="[^"]*"/g, '');
		expect(normalise(fused)).toBe(normalise(plain));
		const comments = (html: string) => html.match(/<!--/g)?.length ?? 0;
		expect(comments(fused)).toBeLessThan(comments(plain));
		// Inside out: the bound toast is refused, every other root fused.
		const roots = notes.filter((n) => n.optimization === 'fuse');
		expect(roots.map((n) => n.applied)).toEqual([false, true, true, true]);
		expect(roots[0]!.reason).toContain('BindDirective');
	}, 60_000);
});

describe('fuse: popup families — Popover and DropdownMenu roots with their triggers, menu and option items', () => {
	const only = (out: { modules: Map<string, string> }) => [...out.modules.values()];
	const compiles = (module: string) => {
		for (const generate of ['server', 'client'] as const) {
			expect(compile(module, { generate, filename: 'Fused.svelte' }).warnings).toEqual([]);
		}
	};
	const importPopover = `import { Popover } from '$ixirjs/ui/components/popover';`;
	const importMenu = `import { DropdownMenu } from '$ixirjs/ui/components/dropdown-menu';`;

	it('fuses an element-less Popover root with its trigger; the portalled content stays a call-site snippet', async () => {
		const body = `<Popover.Root open><Popover.Trigger>Open {n}</Popover.Trigger><Popover.Content class={n}>c</Popover.Content></Popover.Root>`;
		const out = await run(component(importPopover, body), FUSE);
		expect(out.code).toContain(
			'{#snippet ixirSnippet0()}<Popover$Content class={n}>c</Popover$Content>{/snippet}'
		);
		const [module] = only(out);
		expect(module).toContain('const n0 = popoverRoot(id, { open: () => true, disabled: u,');
		expect(module).toContain(
			'const { el: n1, leaf: n1$leaf, args: n1$args } = popoverTrigger(none, n0.bond);'
		);
		// No element of the root's own: the trigger's leaf and the content snippet render in place.
		expect(module).toMatch(
			/<\/script>\n\n\{@render n1\$leaf\(n1, c0, n1\$args\)\}\{@render s0\(\)\}\n/
		);
		compiles(module!);
	});

	it('fuses each menu item as its own unit, handed to a fused root as a call-site snippet', async () => {
		const body = `<DropdownMenu.Root open><DropdownMenu.Trigger>Options</DropdownMenu.Trigger>{#each { length: n } as _, i (i)}<DropdownMenu.Item class={n}>Item {i}</DropdownMenu.Item>{/each}</DropdownMenu.Root>`;
		const out = await run(component(importMenu, body), FUSE);
		expect(out.modules.size).toBe(2);
		expect(out.code).toContain(
			'{#each { length: n } as _, i (i)}<IxirFused$0 e0={n} e1={i} />{/each}'
		);
		const [item, root] = only(out);
		expect(item).toContain(
			'dropdownMenuItem(id, { id: u, disabled: u, as: u }, () => ({ "class": e0 }), SEALED)'
		);
		expect(item).toContain('{@render n0e$leaf(n0e, c0, n0e$args)}');
		expect(root).toContain('dropdownMenuRoot(id, { open: () => true,');
		expect(root).toContain('dropdownMenuTrigger(none, n0.bond)');
		compiles(item!);
		compiles(root!);
	});

	it.each([
		['Select.Item', `import { Select } from '$ixirjs/ui/components/select';`, 'selectItem'],
		['Combobox.Item', `import { Combobox } from '$ixirjs/ui/components/combobox';`, 'comboboxItem'],
		[
			'ContextMenu.Item',
			`import { ContextMenu } from '$ixirjs/ui/components/context-menu';`,
			'dropdownMenuItem'
		]
	])('fuses a lone %s', async (tag, line, recipe) => {
		const out = await run(component(line, `<${tag} value="a" id={n}>A {n}</${tag}>`), FUSE);
		const [module] = only(out);
		expect(module).toContain(`const n0 = ${recipe}(id, { id: () => e0,`);
		compiles(module!);
	});

	it('refuses `bind:open` on a root, which the shipped root owns', async () => {
		const out = await run(
			component(importMenu, '<DropdownMenu.Root bind:open={n}>x</DropdownMenu.Root>'),
			FUSE
		);
		expect(out.modules.size).toBe(0);
		expect(out.notes).toContainEqual(
			expect.objectContaining({ applied: false, reason: expect.stringContaining('BindDirective') })
		);
	});

	describe('end to end through Vite', () => {
		const aliases = [
			{ find: /^\$ixirjs\/ui\//, replacement: lib + '/' },
			{ find: /^\$app\/environment$/, replacement: join(lib, 'test/perf/app-environment.ts') }
		];
		const renderWith = async (
			options: IxirOptions,
			fixture: string,
			props: Record<string, unknown>
		) => {
			const vite = await createServer({
				configFile: false,
				root,
				logLevel: 'silent',
				appType: 'custom',
				server: { middlewareMode: true, hmr: false, watch: null },
				optimizeDeps: { noDiscovery: true },
				resolve: { alias: aliases },
				plugins: [ixir(options), svelte({ preprocess: [vitePreprocess()] })]
			});
			try {
				const { render } = await vite.ssrLoadModule('svelte/server');
				const { default: Fixture } = await vite.ssrLoadModule(join(lib, fixture));
				return render(Fixture, { props }).body as string;
			} finally {
				await vite.close();
			}
		};
		const normalise = (html: string) => html.replace(/<!--[^]*?-->/g, '');
		const comments = (html: string) => html.match(/<!--/g)?.length ?? 0;
		const probe = 'test/contracts/menu-ssr-probe.test.svelte';

		it.each([
			['select', probe, { menu: 'select' }],
			['combobox', probe, { menu: 'combobox' }],
			['dropdown-menu', probe, { menu: 'dropdown-menu' }],
			['context-menu', probe, { menu: 'context-menu' }],
			['select-edge', probe, { menu: 'select-edge' }],
			['dropdown-menu-edge', probe, { menu: 'dropdown-menu-edge' }],
			['the menu bench arm', 'test/perf/vs-shadcn/ixir-menu.test.svelte', { n: 3 }],
			['the popover bench arm', 'test/perf/vs-shadcn/ixir-popover.test.svelte', { n: 3 }]
		])(
			'renders like the unfused one, with fewer anchors: %s',
			async (_, fixture, props) => {
				const notes: IxirNote[] = [];
				const plain = await renderWith({ staticParts: false }, fixture, props);
				const fused = await renderWith({ fuse: true, debug: (n) => notes.push(n) }, fixture, props);
				expect(notes.some((n) => n.optimization === 'fuse' && n.applied)).toBe(true);
				expect(normalise(fused)).toBe(normalise(plain));
				expect(comments(fused)).toBeLessThan(comments(plain));
			},
			60_000
		);
	});
});
