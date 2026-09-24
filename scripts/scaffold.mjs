#!/usr/bin/env node
/**
 * Scaffold a component family.
 *
 * Authoring a bonded family means writing the same eight-ish files every time: a barrel, an atom
 * namespace, four prop-type aliases and four extension interfaces, and one part component per
 * slot. The mechanical share of that was measured at roughly 70%; the remaining 30% — ARIA and
 * keyboard logic, Bond methods, capability choice, motion, markup — is the part worth a human.
 *
 * This emits the 70% in the canonical shape, so "copy the nearest sibling and edit" stops being
 * the only template. It deliberately does NOT introduce a shared runtime `<Part>` wrapper: a
 * component boundary between the family part and Kernel costs ~1 µs per part (about +9% on Card).
 * `Kernel.element` is the answer instead — a function call inside the part's own init, no second
 * component boundary — which is why a generated part is ~20 lines rather than ~30.
 *
 * Usage:
 *   node scripts/scaffold.mjs <name> --slots root,header:trigger,body:content,indicator
 *   node scripts/scaffold.mjs <name> --slots root,item --static
 *   node scripts/scaffold.mjs <name> --slots root,header --out /tmp/preview --dry
 *
 * A slot is `name` or `name:role`. `role` documents the part's relationship role (`trigger`,
 * `content`, `item`, …); the generated code does not use it — the ARIA it implies is yours to write
 * in the part's `attrs`. `root` is implied and always emitted first.
 *
 * Besides the family directory it writes `src/lib/public/components/<name>.ts` (the published
 * barrel) and registers the preset keys in `src/lib/preset/manifest.ts`. Every generated part reads
 * its root's `presets?.<slot>` layer, which puts it on the kernel's generic lane — the
 * `lane-triage.ts` entries that `family-lane-audit.spec.ts` requires are printed, not written.
 *
 * A docs page under `src/routes/docs/components/<name>/` is emitted too — `--no-docs` skips it,
 * `--category` picks its catalog group (default `Display`). The sidebar entry, catalog card,
 * breadcrumbs and prev/next links all derive from that page's `shared.ts` via `$docs/registry`,
 * so the directory is the whole registration.
 */
import { writeFileSync, readFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const COMPONENTS_DIR = join(ROOT, 'src/lib/components');
const PUBLIC_DIR = join(ROOT, 'src/lib/public/components');

// ─── naming ────────────────────────────────────────────────────────────────────

/** kebab-case is the file and directory convention; every other casing derives from it. */
export function pascal(value) {
	let out = '';
	for (const segment of String(value).split('-')) {
		if (segment) out += segment[0].toUpperCase() + segment.slice(1);
	}
	return out;
}

export function camel(value) {
	const p = pascal(value);
	return p ? p[0].toLowerCase() + p.slice(1) : p;
}

/** `date-picker` → `DatePickerBond`, `datePicker`, `DatePicker`. */
export function names(name) {
	return { kebab: name, Pascal: pascal(name), camel: camel(name) };
}

// ─── slot parsing ──────────────────────────────────────────────────────────────

export function parseSlots(input) {
	const slots = [];
	const seen = new Set();
	for (const raw of String(input ?? '').split(',')) {
		const entry = raw.trim();
		if (!entry) continue;
		const [slot, role] = entry.split(':').map((part) => part.trim());
		if (!/^[a-z][a-z0-9-]*$/.test(slot)) {
			throw new Error(`invalid slot "${slot}": use kebab-case starting with a letter`);
		}
		if (seen.has(slot)) throw new Error(`duplicate slot "${slot}"`);
		seen.add(slot);
		slots.push({ slot, role: role || undefined });
	}
	// `root` is not optional: it owns the Bond, the identity seed and the context publication.
	if (!seen.has('root')) slots.unshift({ slot: 'root', role: undefined });
	return slots;
}

// ─── templates ─────────────────────────────────────────────────────────────────

const TODO = 'TODO';

function atomsFile(n, slots) {
	return (
		slots
			.map((s) => `export { default as ${pascal(s.slot)} } from './${n.kebab}-${s.slot}.svelte';`)
			.join('\n') + '\n'
	);
}

function indexFile(n, slots) {
	const direct = slots
		.map(
			(s) =>
				`export { default as ${n.Pascal}${pascal(s.slot)} } from './${n.kebab}-${s.slot}.svelte';`
		)
		.join('\n');
	return `export * as ${n.Pascal} from './atoms';

// Bond/state — part of the extension contract (extend/fuse).
export * from './bond.svelte';

export * from './types';

// The same parts, named directly. \`<${n.Pascal}.Root>\` is a member expression, so the compiler
// treats it as a DYNAMIC component with a fragment boundary per part. Reach for these where one
// part renders many times — a long list, a grid cell, a table row.
${direct}
`;
}

/** The published barrel — `src/lib/public/components/<name>.ts`, the shape the others have. */
function publicFile(n, slots, isStatic) {
	const head = `export { ${n.Pascal} } from '$ixirjs/ui/components/${n.kebab}';
export type * from '$ixirjs/ui/components/${n.kebab}/types';
`;
	if (isStatic) return head;
	const parts = slots.map((s) => `\t${n.Pascal}${pascal(s.slot)}`).join(',\n');
	return `${head}
// The parts by name, beside the namespace. Use these where one part renders many times.
export {
${parts}
} from '$ixirjs/ui/components/${n.kebab}';
`;
}

function typesFile(n, slots) {
	const extend = slots
		.map((s) => `export interface ${n.Pascal}${pascal(s.slot)}ExtendProps {}`)
		.join('\n\n');

	// `PlainPartProps`, not `RenderProps`: a scaffolded part IS its element (`<div {...el.attrs}>`),
	// which types `as`, `base`, motion and the renderer lifecycle attributes `never` so a consumer
	// learns at the call site. A part that grows a reason to dispatch — a transition, a `base`, a
	// polymorphic tag — swaps to `RenderProps` and binds a leaf.
	const propsFor = (s) => {
		const head = `export type ${n.Pascal}${pascal(s.slot)}Props = PlainPartProps<'div', ${n.Pascal}Children> &`;
		if (s.slot !== 'root') {
			return `${head}\n\t${n.Pascal}${pascal(s.slot)}ExtendProps;`;
		}
		return `${head}
	${n.Pascal}RootExtendProps & {
		disabled?: boolean;
		factory?: Factory<${n.Pascal}Bond>;
		/** Per-instance presentation layers, one per part. */
		presets?: ${n.Pascal}Presets | undefined;
	};`;
	};

	const layers = slots.map((s) => `\t${camel(s.slot)}?: PresetLike;`).join('\n');

	return `import type { Snippet } from 'svelte';
import type { BondPresetLayers, PlainPartProps, SnippetProps } from '$ixirjs/ui/authoring';
import type { PresetLike } from '$ixirjs/ui/preset';
import type { Factory } from '$ixirjs/ui/types';
import type { ${n.Pascal}Bond } from './bond.svelte';

// Extension points: merge custom props into ${n.kebab} parts by augmenting these interfaces.
${extend}

/** Per-instance presentation layers the root hands each part (\`presets.<slot>\`). */
export interface ${n.Pascal}Presets extends BondPresetLayers {
${layers}
}

// Snippet props
export interface ${n.Pascal}SnippetProps extends SnippetProps {
	${n.camel}: ${n.Pascal}Bond;
}

export type ${n.Pascal}Children = Snippet<[${n.Pascal}SnippetProps]>;

${slots.map(propsFor).join('\n\n')}
`;
}

function bondFile(n, slots) {
	// A family's shared object is a plain state class published under one `Kernel.context`. Ids
	// derive from the root's `$props.id()` seed, so cross-part ARIA resolves on the server too.
	const partIds = slots
		.map(
			(s) =>
				`\tget ${camel(s.slot)}Id(): string {\n\t\treturn Kernel.id(this.id, '${n.kebab}-${s.slot}');\n\t}`
		)
		.join('\n');

	return `import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { BondStateProps } from '$ixirjs/ui/authoring';

// -----------------------------------------------------------------------------
// Public types
// -----------------------------------------------------------------------------

export type ${n.Pascal}BondProps = BondStateProps & {
	disabled?: boolean | undefined;
};

// -----------------------------------------------------------------------------
// Shared state
// -----------------------------------------------------------------------------

export const ${n.Pascal}Context = Kernel.context<${n.Pascal}Bond>('bond/${n.kebab}');

export class ${n.Pascal}Bond {
	readonly name = '${n.kebab}';
	readonly props: ${n.Pascal}BondProps;

	constructor(props: ${n.Pascal}BondProps) {
		this.props = props;
		// ${TODO}: build the behaviour models this family needs — createDisclosure, createSelection,
		// createRovingFocus from '$ixirjs/ui/capability'. They are plain functions; what they used to
		// project onto an element is written literally in each part's \`attrs\`.
	}

	static create(props: ${n.Pascal}BondProps): ${n.Pascal}Bond {
		return new ${n.Pascal}Bond(props);
	}

	/** The family's identity seed — the root's \`$props.id()\`. */
	get id(): string {
		return this.props.id ?? '${n.kebab}';
	}
${partIds}

	// Read through predicates: is*/has*/can* for booleans, plain nouns otherwise.
	get isDisabled(): boolean {
		return this.props.disabled ?? false;
	}

	// ${TODO}: mutate through methods (open(), toggle(), select()); parts call these and never
	// write props directly.
}
`;
}

function rootFile(n) {
	return `<script lang="ts">
	import { untrack } from 'svelte';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { ${n.Pascal}Bond, ${n.Pascal}Context } from './bond.svelte';
	import type { ${n.Pascal}RootProps } from './types';

	const ID = $props.id();

	let {
		disabled = false,
		factory = undefined,
		presets = undefined,
		children = undefined,
		...restProps
	}: ${n.Pascal}RootProps = $props();

	// Live props: the Bond reads through these getters, so a prop change is seen where it is read.
	const bondProps = {
		get id() {
			return ID;
		},
		get disabled() {
			return disabled;
		},
		get presets() {
			return presets;
		}
	};
	// \`factory\` is read once, at init, by design.
	const build = untrack(() => factory);
	const ${n.camel} = ${n.Pascal}Context.share(
		build ? build(bondProps) : ${n.Pascal}Bond.create(bondProps)
	);
	export const getBond = () => ${n.camel};

	const el = Kernel.element(() => restProps, {
		preset: '${n.kebab}',
		class: '${n.kebab}',
		state: ${n.camel},
		layer: () => presets?.root,
		variantProps: () => ({ disabled }),
		attrs: () => ({ id: ${n.camel}.rootId })
	});
</script>

<div {...el.attrs}>{@render children?.({ ${n.camel}: ${n.camel} })}</div>
`;
}

function partFile(n, slot) {
	return `<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { ${n.Pascal}Context } from './bond.svelte';
	import type { ${n.Pascal}${pascal(slot)}Props } from './types';

	const props: ${n.Pascal}${pascal(slot)}Props = $props();
	const ${n.camel} = ${n.Pascal}Context.getOrThrow(
		'<${n.Pascal}.${pascal(slot)} /> must be used within a <${n.Pascal}.Root />'
	);

	const el = Kernel.element(() => props, {
		preset: '${n.kebab}.${slot}',
		class: '${n.kebab}-${slot}',
		state: ${n.camel},
		layer: () => ${n.camel}.props.presets?.${camel(slot)},
		attrs: () => ({ id: ${n.camel}.${camel(slot)}Id })
	});
</script>

<div {...el.attrs}>{@render props.children?.({ ${n.camel}: ${n.camel} })}</div>
`;
}

/** A static module: component + types + index, no Bond, no Atom (the Button shape). */
function staticFile(n) {
	return `<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { ${n.Pascal}Props } from './types';

	const props: ${n.Pascal}Props = $props();

	const el = Kernel.element(() => props, { preset: '${n.kebab}', class: '${n.kebab}' });
</script>

<div {...el.attrs}>{@render props.children?.()}</div>
`;
}

function staticTypesFile(n) {
	return `import type { Snippet } from 'svelte';
import type { PlainPartProps } from '$ixirjs/ui/authoring';

// Extension point: merge custom props by augmenting this interface.
export interface ${n.Pascal}ExtendProps {}

// The module IS its \`<div>\`: no \`as\`/\`base\`/motion until it has a reason to dispatch.
export type ${n.Pascal}Props = PlainPartProps<'div', Snippet> & ${n.Pascal}ExtendProps;
`;
}

function staticIndexFile(n) {
	return `export { default as ${n.Pascal} } from './${n.kebab}.svelte';
export * from './types';
`;
}

// ─── planning ──────────────────────────────────────────────────────────────────

/** Pure: returns the file map so the emitted shape is testable without touching disk. */
export function planFamily(name, slotInput, { static: isStatic = false } = {}) {
	const n = names(name);
	if (!/^[a-z][a-z0-9-]*$/.test(n.kebab)) {
		throw new Error(`invalid component name "${name}": use kebab-case starting with a letter`);
	}

	if (isStatic) {
		return {
			[`${n.kebab}.svelte`]: staticFile(n),
			'types.ts': staticTypesFile(n),
			'index.ts': staticIndexFile(n)
		};
	}

	const slots = parseSlots(slotInput);
	const files = {
		'bond.svelte.ts': bondFile(n, slots),
		'types.ts': typesFile(n, slots),
		'atoms.ts': atomsFile(n, slots),
		'index.ts': indexFile(n, slots)
	};
	for (const { slot } of slots) {
		files[`${n.kebab}-${slot}.svelte`] = slot === 'root' ? rootFile(n) : partFile(n, slot);
	}
	return files;
}

/** The published barrel's source, for the planned family. */
export function planPublic(name, slotInput, { static: isStatic = false } = {}) {
	return publicFile(names(name), isStatic ? [] : parseSlots(slotInput), isStatic);
}

// ─── docs page ─────────────────────────────────────────────────────────────────

const DOCS_DIR = join(ROOT, 'src/routes/docs/components');

/**
 * The four files a docs page is made of, in the shape the other 41 already have.
 *
 * `props.ts` is deliberately absent: `scripts/sync-props.mjs` generates it from the family's own
 * `types.ts`, and a scaffolded copy would be a second, immediately-stale source. That is also why
 * `sync:props` is the first of the printed next steps — `content.svelte` imports the tables this
 * plan does not write, so the page does not type-check until the generator has run once.
 *
 * Everything else the page needs is derived: the sidebar entry, the catalog card, the breadcrumb
 * trail and the prev/next links all come from `shared.ts` via `$docs/registry`, so creating this
 * directory is the whole of "add a component to the docs".
 */
export function planDocs(name, slotInput, { static: isStatic = false, category = 'Display' } = {}) {
	const n = names(name);
	const slots = isStatic ? [{ slot: 'root' }] : parseSlots(slotInput);

	// `sync-props.mjs` exports one table per `*Props` type, named by lowercasing the type's first
	// letter. For a bonded family that is `<Family><Slot>Props`; a static one declares `<Family>Props`.
	const tableFor = (slot) => (isStatic ? `${n.camel}Props` : `${n.camel}${pascal(slot)}Props`);
	const labelFor = (slot) =>
		isStatic ? n.Pascal : slot === 'root' ? `${n.Pascal}.Root` : `${n.Pascal}.${pascal(slot)}`;
	const presetFor = (slot) => (slot === 'root' ? n.kebab : `${n.kebab}.${slot}`);

	const tables = slots.map(({ slot }) => tableFor(slot));
	const sections = slots
		.map(
			({ slot }) =>
				`\t\t{ label: '${labelFor(slot)}', presetKey: '${presetFor(slot)}', props: ${tableFor(slot)} }`
		)
		.join(',\n');

	const usage = isStatic
		? `<${n.Pascal}>${TODO}</${n.Pascal}>`
		: slots
				.filter(({ slot }) => slot !== 'root')
				.map(({ slot }) => `\t<${n.Pascal}.${pascal(slot)}>${TODO}</${n.Pascal}.${pascal(slot)}>`)
				.join('\n') || `\t${TODO}`;

	const example = isStatic
		? `<script lang="ts">
	import { ${n.Pascal} } from '$lib/components/${n.kebab}';
</script>

${usage}
`
		: `<script lang="ts">
	import { ${n.Pascal} } from '$lib/components/${n.kebab}';
</script>

<${n.Pascal}.Root>
${usage}
</${n.Pascal}.Root>
`;

	return {
		'+page.svelte': `<script lang="ts">
	import { metadata } from './shared';
	import Content from './content.svelte';
</script>

<svelte:head>
	<title>{metadata.title}</title>
	<meta name="description" content={metadata.description} />
</svelte:head>

<Content contentType="html" />
`,

		'shared.ts': `const presetCode = \`import { setPreset } from '@ixirjs/ui/preset';

const preset = setPreset({
	'${presetFor('root')}': () => ({ class: '${TODO}' })
});\`;

export const metadata = {
	title: '${n.Pascal} - IXIR UI',
	description: '${TODO} — one sentence, used as the page <meta description>.',
	componentTitle: '${n.Pascal}',
	componentDescription: '${TODO} — the page subtitle, a sentence or two.',
	summary: '${TODO} — the terse catalog-card blurb, no trailing period',
	category: '${category}' as const,
	componentType: '${isStatic ? 'simple' : 'compound'}' as const,
	status: 'beta' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { ${n.Pascal} } from '@ixirjs/ui';",
	examples: {
		preset: presetCode
	},
	accessibility: ['${TODO} — one line per guarantee: roles, keyboard, focus, screen-reader']
};
`,

		'content.svelte': `<script lang="ts">
	import { createExampleLoader } from '$docs/utils/example-loader';
	import { DocComponentPage, DocExample, DocCode, DocPropsTabs } from '$docs/components';
	import type { PropsSection } from '$docs/components';
	import { ${tables.join(', ')} } from './props';
	import { metadata } from './shared';
	import type { DocMode } from '$docs/context/doc-mode.svelte';
	import type { Frontmatter } from '$docs/md/frontmatter';

	let { contentType = 'html' }: { contentType?: DocMode } = $props();

	const frontmatter: Frontmatter = {
		id: '${n.kebab}',
		title: '${n.Pascal}',
		category: 'components',
		depth: 'beginner',
		prerequisites: [],
		related: []
	};

	const apiSections: PropsSection[] = [
${sections}
	];

	const _loaders = import.meta.glob('./examples/*.svelte');
	const _sources = import.meta.glob('./examples/*.svelte', {
		query: '?raw',
		import: 'default',
		eager: true
	}) as Record<string, string>;
	const ex = createExampleLoader(_loaders, _sources);
</script>

<DocComponentPage {contentType} {metadata} {frontmatter}>
	{#snippet preset()}
		<DocCode code={metadata.examples.preset} lang="typescript" />
	{/snippet}

	{#snippet examples()}
		<DocExample
			title="Basic ${n.Pascal}"
			description="${TODO} — what this example shows."
			{...ex('./examples/basic.svelte')}
		/>
	{/snippet}

	{#snippet apiReference()}
		<DocPropsTabs sections={apiSections} />
	{/snippet}
</DocComponentPage>
`,

		'examples/basic.svelte': example
	};
}

// ─── preset manifest ───────────────────────────────────────────────────────────

const MANIFEST_PATH = join(ROOT, 'src/lib/preset/manifest.ts');

/**
 * The preset keys a generated family declares.
 *
 * The root part names `<name>` and every other part `<name>.<slot>` as its literal `preset`, so
 * those are exactly the keys the family looks up at runtime.
 */
export function presetKeysFor(name, slotInput, { static: isStatic = false } = {}) {
	const n = names(name);
	if (isStatic) return [n.kebab];
	return parseSlots(slotInput).map((s) => (s.slot === 'root' ? n.kebab : `${n.kebab}.${s.slot}`));
}

/**
 * Registering is not optional politeness — it is what makes the generated code compile.
 * `PresetKey` is a closed union over this manifest, so an unregistered key is a type error in a
 * static module, and `manifest.spec.ts` independently fails any production file that declares a
 * fallback the manifest does not contain. Leaving this to a follow-up step means every scaffold
 * starts red.
 */
export function withPresetKeys(source, keys) {
	const match = source.match(/export const BUILT_IN_PRESET_KEYS = \[([\s\S]*?)\n\] as const;/);
	if (!match) throw new Error('could not locate BUILT_IN_PRESET_KEYS in the preset manifest');

	const existing = [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
	const merged = [...new Set([...existing, ...keys])].sort();
	if (merged.length === existing.length) return { source, added: [] };

	const body = merged.map((key) => `\t'${key}'`).join(',\n');
	return {
		source: source.replace(match[0], `export const BUILT_IN_PRESET_KEYS = [\n${body}\n] as const;`),
		added: merged.filter((key) => !existing.includes(key))
	};
}

// ─── lane triage ───────────────────────────────────────────────────────────────

/**
 * The `LANE_TRIAGE` entries a generated family needs. Every bonded part reads its root's
 * `presets?.<slot>` layer (the family preset-layer cascade), which takes it off the static lane;
 * `family-lane-audit.spec.ts` fails until each is named. Printed rather than written: the triage
 * is a reviewed verdict table, and an entry is a claim a human should make. A static module declares
 * no layer and stays on the static lane, so it needs none.
 */
export function laneTriageFor(name, slotInput, { static: isStatic = false } = {}) {
	if (isStatic) return [];
	const n = names(name);
	return parseSlots(slotInput).map(({ slot }) => ({
		part: `${n.kebab}/${n.kebab}-${slot}.svelte`,
		preset: slot === 'root' ? n.kebab : `${n.kebab}.${slot}`,
		verdict: 'justified',
		ref: 'docs/architecture/kernel-resolve.md#3',
		note: `family preset-layer slot (presets?.${camel(slot)}) — layer reads the Bond`
	}));
}

// ─── cli ───────────────────────────────────────────────────────────────────────

function parseArgs(argv) {
	const options = {
		name: undefined,
		slots: 'root',
		static: false,
		dry: false,
		out: undefined,
		presets: true,
		docs: true,
		// For a family that already exists and only lacks its page — the ten that predate docs
		// emission. Skips the family files and the preset manifest, both already in place.
		docsOnly: false,
		category: 'Display'
	};
	for (let index = 0; index < argv.length; index++) {
		const arg = argv[index];
		if (arg === '--static') options.static = true;
		else if (arg === '--dry') options.dry = true;
		else if (arg === '--no-presets') options.presets = false;
		else if (arg === '--no-docs') options.docs = false;
		else if (arg === '--docs-only') options.docsOnly = true;
		else if (arg === '--slots') options.slots = argv[++index];
		else if (arg === '--category') options.category = argv[++index];
		else if (arg === '--out') options.out = argv[++index];
		else if (!arg.startsWith('-') && !options.name) options.name = arg;
		else throw new Error(`unexpected argument "${arg}"`);
	}
	if (!options.name) throw new Error('a component name is required');
	return options;
}

function main() {
	const options = parseArgs(process.argv.slice(2));
	const files = options.docsOnly
		? {}
		: planFamily(options.name, options.slots, { static: options.static });
	const target = options.out ? join(options.out, options.name) : join(COMPONENTS_DIR, options.name);

	// An out-of-tree preview gets its docs page beside the family rather than in the routes tree,
	// for the same reason `--out` skips the preset manifest: nothing outside the repo's own
	// directories should be written on the strength of a preview flag.
	const docs = options.docs
		? planDocs(options.name, options.slots, {
				static: options.static,
				category: options.category
			})
		: {};
	const docsTarget = options.out
		? join(options.out, options.name, 'docs')
		: join(DOCS_DIR, options.name);
	// The published barrel. A preview keeps it beside the family, like the docs page.
	const publicSource = options.docsOnly
		? undefined
		: planPublic(options.name, options.slots, { static: options.static });
	const publicTarget = options.out
		? join(options.out, options.name, 'public.ts')
		: join(PUBLIC_DIR, `${options.name}.ts`);

	if (options.dry) {
		for (const [file, content] of Object.entries(files)) {
			console.log(`\n─── ${join(target, file)} ${'─'.repeat(Math.max(0, 60 - file.length))}`);
			console.log(content);
		}
		for (const [file, content] of Object.entries(docs)) {
			console.log(`\n─── ${join(docsTarget, file)} ${'─'.repeat(Math.max(0, 60 - file.length))}`);
			console.log(content);
		}
		if (publicSource) {
			console.log(`\n─── ${publicTarget} ${'─'.repeat(40)}`);
			console.log(publicSource);
		}
		printLaneTriage(options);
		return;
	}

	// Never overwrite: scaffolding is for new families, and a half-generated directory over an
	// authored one is far worse than a refusal.
	if (!options.docsOnly && existsSync(target) && readdirSync(target).length > 0) {
		throw new Error(`${target} already exists and is not empty`);
	}
	if (existsSync(docsTarget) && readdirSync(docsTarget).length > 0) {
		throw new Error(`${docsTarget} already exists and is not empty`);
	}
	if (publicSource && existsSync(publicTarget)) {
		throw new Error(`${publicTarget} already exists`);
	}
	if (Object.keys(files).length > 0) {
		mkdirSync(target, { recursive: true });
		for (const [file, content] of Object.entries(files)) {
			writeFileSync(join(target, file), content);
		}
	}
	for (const [file, content] of Object.entries(docs)) {
		const path = join(docsTarget, file);
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, content);
	}
	if (publicSource) {
		mkdirSync(dirname(publicTarget), { recursive: true });
		writeFileSync(publicTarget, publicSource);
		console.log(`wrote the published barrel → ${publicTarget}\n`);
	}

	// Line breaks depend on name length, so the templates cannot be Prettier-clean for every name.
	// Formatting what was written keeps the first `bun run lint` from failing on a fresh scaffold.
	const written = [
		Object.keys(files).length > 0 && target,
		Object.keys(docs).length > 0 && docsTarget,
		publicSource && publicTarget
	].filter(Boolean);
	execFileSync(
		join(ROOT, 'node_modules/.bin/prettier'),
		['--write', '--log-level', 'warn', ...written],
		{
			cwd: ROOT,
			stdio: 'inherit'
		}
	);

	if (Object.keys(files).length > 0) {
		console.log(`scaffolded ${Object.keys(files).length} files → ${target}\n`);
		for (const file of Object.keys(files)) console.log(`  ${file}`);
	}
	if (Object.keys(docs).length > 0) {
		console.log(`\nscaffolded ${Object.keys(docs).length} files → ${docsTarget}\n`);
		for (const file of Object.keys(docs)) console.log(`  ${file}`);
	}

	// Skipped for an out-of-tree preview: registering keys for a family that does not live in the
	// components directory would leave the manifest describing something that is not there.
	let added = [];
	if (options.presets && !options.out && !options.docsOnly) {
		const keys = presetKeysFor(options.name, options.slots, { static: options.static });
		const result = withPresetKeys(readFileSync(MANIFEST_PATH, 'utf8'), keys);
		if (result.added.length > 0) writeFileSync(MANIFEST_PATH, result.source);
		added = result.added;
		if (added.length > 0) {
			console.log(`\nregistered ${added.length} preset keys → src/lib/preset/manifest.ts`);
			for (const key of added) console.log(`  ${key}`);
		}
	}

	const steps = options.docsOnly
		? ['bun run check && bun run lint']
		: [
				`fill the ${TODO}s in bond.svelte.ts — capabilities, state methods, predicates`,
				'add default styling for the new preset keys in src/lib/preset/default.ts',
				'paste the lane-triage entries above into src/lib/test/contracts/lane-triage.ts',
				'add the family to src/lib/index.ts if it belongs on the root barrel',
				'bun run check && bun run lint && bun run test:unit -- --run'
			];
	// First, not last: `content.svelte` imports the prop tables, and nothing generates them until
	// this runs — so the page does not type-check in between.
	if (Object.keys(docs).length > 0) {
		steps.unshift(
			'bun run sync:props — writes the props.ts the docs page imports',
			`fill the ${TODO}s in the docs page — shared.ts copy, the basic example, accessibility`
		);
	}
	if (!options.presets || options.out) {
		steps.unshift('register this family’s preset keys in src/lib/preset/manifest.ts');
	}
	printLaneTriage(options);
	console.log('\nNext:');
	steps.forEach((step, index) => console.log(`  ${index + 1}. ${step}`));
	console.log('');
}

function printLaneTriage(options) {
	if (options.docsOnly) return;
	const entries = laneTriageFor(options.name, options.slots, { static: options.static });
	if (entries.length === 0) return;
	console.log('\nlane-triage entries (src/lib/test/contracts/lane-triage.ts, LANE_TRIAGE):');
	for (const entry of entries) {
		console.log(`\t{
\t\tpart: '${entry.part}',
\t\tpreset: '${entry.preset}',
\t\tverdict: 'justified',
\t\tref: CASCADE,
\t\tnote: '${entry.note}'
\t},`);
	}
}

// Only run as a CLI; importing this module (the spec does) must have no side effects.
if (process.argv[1] && process.argv[1].endsWith('scaffold.mjs')) {
	try {
		main();
	} catch (error) {
		console.error(`[scaffold] ${error.message}`);
		process.exit(1);
	}
}
