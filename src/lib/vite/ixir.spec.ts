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
			'cardRoot(id, { disabled: u, clickable: u, onclick: u, onkeydown: u, factory: undefined }, () => ({ "class": p.e0 }), SEALED)'
		);
		expect(module).toContain('const n1 = cardHeader(none, n0.bond);');
		expect(module).toContain('<h3 {...n2.attrs}>Title {p.e1}</h3>');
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
		expect(module).toContain('const { ixirSnippet0: s0, ixirSnippet1: s1 } = p;');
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
				'datagridRow(id, { value: () => p.e0, data: u, rows: u, factory: undefined }, none, SEALED)'
			);
			expect(module).toContain('const n1 = datagridCell(none, n0.bond);');
			expect(module).toMatch(/import ".*datagrid\/row\/datagrid-row\.css";/);
			// Root and Body stay components; only the row inside the each was replaced. `x` is read
			// twice (`value={x}`, `{x}`) but is one prop.
			expect(out.code).toContain('{#each xs as x (x)}<IxirFused$0 e0={x} />{/each}');
			expect(module).toContain('<div {...n1.attrs}>{p.e0}</div>');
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
		const roots = notes.filter((n) => n.optimization === 'fuse');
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
			expect(notes.filter((n) => n.optimization === 'fuse').map((n) => n.applied)).toEqual([
				false,
				true,
				true
			]);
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
			const roots = notes.filter((n) => n.optimization === 'fuse');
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
		['input', 'components/input', 'recipes.svelte.ts']
	])('%s: every part calls its recipe and renders its tag or leaf', (_, family, recipesFile) => {
		const base = join(lib, family);
		const manifest = JSON.parse(readFileSync(join(base, 'fuse.json'), 'utf8'));
		const recipes = readFileSync(join(base, recipesFile), 'utf8');
		type Spec = { recipe: string; tag: string; dispatch?: boolean; fallback?: string };
		for (const [part, spec] of Object.entries<Spec>(manifest.parts)) {
			const source = readFileSync(join(base, part), 'utf8');
			expect(source, part).toContain(`${spec.recipe}`);
			expect(source, part).toMatch(
				spec.dispatch ? /\{@render leaf\(el, / : new RegExp(`<${spec.tag} \\{\\.\\.\\.el\\.attrs`)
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
