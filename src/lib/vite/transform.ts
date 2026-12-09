/**
 * The `ixir()` plugin's transform — internal and resolver-agnostic, so it is testable without
 * Vite. The public surface is `./index.ts`; nothing here is exported from the package.
 */
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import MagicString from 'magic-string';
import { parse } from 'svelte/compiler';
import type { IxirNote } from './index.js';
/** Svelte's modern AST and ESTree, read structurally; the plugin only ever reads fields. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;
export type Resolve = (source: string, importer: string) => Promise<string | undefined | null>;
type Target = { kind: 'static'; file?: string } | { kind: 'namespace'; id: string };
/** What a tag name resolves to: `resolveTag` never yields a namespace. */
type Resolved = { kind: 'static'; file?: string } | { kind: 'none'; reason: string };
type Spec = {
	recipe: string;
	tag: string;
	root?: boolean;
	input?: string[];
	once?: string[];
	/** Renders through its recipe's leaf: `{ el, leaf, args }`, `{@render leaf(el, children, args)}`. */
	dispatch?: boolean;
	/** A dispatching part rendered only while its recipe's `open()` holds (an accordion body). */
	gate?: boolean;
	/**
	 * A literal part whose element always renders but whose children wait for its recipe's `live()`
	 * (a tree body, built on first open). The recipe returns `{ el, live }`.
	 */
	lazy?: boolean;
	/** A root that derives no part ids (`false`): its `id` argument is `''`, with no `$props.id()`. */
	id?: false;
	/**
	 * A root that renders no element of its own (`false`): its recipe returns `{ bond }` and its
	 * children render in place (Popover.Root, DropdownMenu.Root). `tag` is then unused.
	 */
	element?: false;
	/** `./file.svelte#name`: the module-exported snippet a dispatching part renders with no children. */
	fallback?: string;
	/**
	 * Props a leaf part accepts as `bind:`. Each arrives as the recipe's third argument,
	 * `{ name: [get, set] }`, built at the call site; any other directive still refuses fusion.
	 */
	bind?: string[];
};
type Manifest = {
	family: string;
	recipes: string;
	imports?: string[];
	ordered?: boolean;
	inert?: string[];
	parts: Record<string, Spec>;
	/** Absolute path of the `fuse.json`. */
	path: string;
};
type Part = { manifest: Manifest; spec: Spec };
type Context = {
	resolve: Resolve;
	importer: string;
	imports: Map<string, { source: string; imported: string }>;
	shadowed: Set<string>;
	tags: Map<string, Promise<Resolved>>;
	/** `partOf` per tag name: the fuse loop and `child` both ask, and each miss stats manifests. */
	parts: Map<string, Promise<Part | null>>;
	/** Every file a decision read: barrels, manifests, recipes. Watched, so an edit re-transforms. */
	deps: Set<string>;
	/** `resolve` per `importer\0source`: eight card parts walk the same barrel and namespace hops. */
	files: Map<string, Promise<string | undefined>>;
	/** The importer has a `<style>`: its elements carry its scope class only where it renders them. */
	scoped: boolean;
};
export type TransformOptions = {
	staticParts: boolean;
	fuse: false | { families?: Set<string> | undefined };
};
export type TransformResult = {
	code: string;
	map: ReturnType<MagicString['generateMap']> | null;
	modules: Map<string, string>;
	notes: IxirNote[];
	deps: Set<string>;
};

const COMPONENT_TAG = /<([A-Z][\w$]*|[A-Za-z_$][\w$]*\.)/;
export const VIRTUAL = 'virtual:ixir-fused/';
const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/;

const encode = (path: string) => Buffer.from(path).toString('base64url');
export function callerOf(vid: string) {
	const encoded = vid.slice(VIRTUAL.length).split('/')[0];
	return encoded ? Buffer.from(encoded, 'base64url').toString() : undefined;
}

/**
 * The transform, resolver-agnostic so it is testable without Vite. `resolve(source, importer)`
 * returns a file path or nothing. Returns `undefined` when the file has no component tag.
 */
export async function transform(
	code: string,
	id: string,
	resolve: Resolve,
	opts: TransformOptions = { staticParts: true, fuse: false }
): Promise<TransformResult | undefined> {
	if (!COMPONENT_TAG.test(code)) return;
	const ast = parse(code, { modern: true }) as Node;
	const tags: Node[] = [];
	const shadowed = new Set<string>();
	collect(ast.fragment, tags, shadowed);
	// An instance-script declaration shadows a module-script import of the same name: the template
	// sees the declaration, so the import proves nothing about the tag.
	for (const stmt of ast.instance?.content.body ?? []) {
		const decl = stmt.type === 'ExportNamedDeclaration' ? stmt.declaration : stmt;
		if (decl?.type === 'VariableDeclaration') {
			for (const d of decl.declarations) identifiers(d.id, shadowed);
		} else if (decl?.type === 'FunctionDeclaration' || decl?.type === 'ClassDeclaration') {
			if (decl.id) shadowed.add(decl.id.name);
		}
	}
	const ctx: Context = {
		resolve,
		importer: id,
		imports: importsOf(ast),
		shadowed,
		tags: new Map(),
		parts: new Map(),
		deps: new Set(),
		files: new Map(),
		scoped: !!ast.css
	};
	const s = new MagicString(code);
	const notes: IxirNote[] = [];
	const note = (
		optimization: IxirNote['optimization'],
		tag: Node,
		applied: boolean,
		reason?: string
	) =>
		notes.push({
			optimization,
			tag: tag.name,
			file: id,
			line: lineOf(code, tag.start),
			applied,
			...(reason ? { reason } : {})
		});

	const aliases = new Map<string, string>();
	if (opts.staticParts) {
		for (const tag of tags) {
			if (!tag.name.includes('.')) continue;
			if (!aliases.has(tag.name)) {
				const target = await resolveTag(ctx, tag.name);
				if (target.kind !== 'static') {
					note('staticParts', tag, false, target.reason);
					continue;
				}
				aliases.set(tag.name, freeName(code, tag.name.replaceAll('.', '$')));
			}
			const alias = aliases.get(tag.name)!;
			s.overwrite(tag.start + 1, tag.start + 1 + tag.name.length, alias);
			if (code.slice(tag.end - 2, tag.end) !== '/>') {
				const close = code.lastIndexOf(`</${tag.name}`, tag.end);
				s.overwrite(close + 2, close + 2 + tag.name.length, alias);
			}
			note('staticParts', tag, true);
		}
	}

	const modules = new Map<string, string>();
	const fusedImports: string[] = [];
	if (opts.fuse) {
		// Inside out: an inner unit is fused first, so an outer unit that hands it to a call-site
		// snippet slices the inner unit's already-rewritten call site out of the MagicString.
		for (const tag of [...tags].reverse()) {
			const part = await partOf(ctx, tag.name);
			if (!part?.spec.root) continue;
			if (opts.fuse.families && !opts.fuse.families.has(part.manifest.family)) {
				note('fuse', tag, false, `family "${part.manifest.family}" is not in fuse.families`);
				continue;
			}
			const plan = await fusePlan(ctx, code, s, tag, part);
			if ('reason' in plan) {
				note('fuse', tag, false, plan.reason);
				continue;
			}
			const hash = createHash('sha1').update(plan.module).digest('hex').slice(0, 12);
			const vid = `${VIRTUAL}${encode(id)}/${hash}.svelte`;
			modules.set(vid, plan.module);
			const name = freeName(code, `IxirFused$${fusedImports.length}`);
			fusedImports.push(`import ${name} from ${JSON.stringify(vid)};`);
			const attrs = plan.props.map(({ key, source }) => ` ${key}={${source}}`).join('');
			const body = plan.snippets.map(({ key, source }) => `{#snippet ${key}()}${source}{/snippet}`);
			s.overwrite(
				tag.start,
				tag.end,
				body.length ? `<${name}${attrs}>${body.join('')}</${name}>` : `<${name}${attrs} />`
			);
			note('fuse', tag, true);
		}
	}

	// An alias whose every use was fused away is not declared.
	const out = s.toString();
	const decls = [
		...fusedImports,
		...[...aliases]
			.filter(([, alias]) => out.includes(`<${alias}`))
			.map(([name, alias]) => `const ${alias} = ${name};`)
	];
	if (!decls.length) return { code, map: null, modules, notes, deps: ctx.deps };
	// The instance script, so an alias reads the namespace at render time — never during module
	// evaluation, where an import cycle could still have the member in its TDZ. Created when absent;
	// plain JS, so it needs no `lang`.
	if (ast.instance) {
		s.appendLeft(code.lastIndexOf('</script', ast.instance.end), `\n;${decls.join(' ')}\n`);
	} else {
		s.prepend(`<script>${decls.join(' ')}</script>\n`);
	}
	return {
		code: s.toString(),
		map: s.generateMap({ hires: true, source: id }),
		modules,
		notes,
		deps: ctx.deps
	};
}

// ─── Fusion ─────────────────────────────────────────────────────────────────────────────────────

class Abort extends Error {}

type Plan =
	| {
			module: string;
			props: { key: string; source: string }[];
			snippets: { key: string; source: string }[];
	  }
	| { reason: string };

/**
 * The generated component for one fusion unit, and what the call site passes it: every expression
 * becomes a prop (`e0…`) so it keeps the caller's scope and reactivity, and every node that is not a
 * part, plain element or text becomes a snippet declared at the call site.
 */
async function fusePlan(
	ctx: Context,
	code: string,
	s: MagicString,
	root: Node,
	rootPart: Part
): Promise<Plan> {
	const { manifest } = rootPart;
	const props: { key: string; source: string }[] = [];
	const snippets: { key: string; source: string }[] = [];
	const hoisted: string[] = [];
	const calls: string[] = [];
	/** Snippets the generated component declares: a dispatching part's children and gated branch, and a
	 * lazy part's children and live gate. */
	const locals: string[] = [];
	const fallbacks = new Map<string, { file: string; name: string; local: string }>();
	let gated = 0;
	// `open` or `open={true}` on the root: its lazy parts render at mount.
	const startsOpen = root.attributes.some(
		(a: Node) =>
			a.type === 'Attribute' &&
			a.name === 'open' &&
			(a.value === true ||
				(a.value?.type === 'ExpressionTag' &&
					a.value.expression.type === 'Literal' &&
					a.value.expression.value === true))
	);
	const used = new Set<string>();
	// An ordered family's parts claim things in init order (column ordinals, the tab stop), and
	// every fused recipe runs before any snippet renders. So once a snippet that might initialize
	// a part has been emitted, no later part may be fused.
	let opaqueBefore = false;

	/** One prop per distinct call-site expression: `{x}` twice is one getter built, read twice. */
	const propSource = (source: string) => {
		let hit = props.find((p) => p.source === source);
		if (!hit) props.push((hit = { key: `e${props.length}`, source }));
		return hit.key;
	};
	const prop = (node: Node) => propSource(code.slice(node.start, node.end));
	/** `nodes` (one, or a run of siblings) as one call-site snippet, evaluated only when rendered. */
	const snippet = async (...nodes: Node[]) => {
		for (const node of nodes) {
			if (manifest.ordered && !opaqueBefore && !(await inert(ctx, manifest, node))) {
				opaqueBefore = true;
			}
		}
		const key = `ixirSnippet${snippets.length}`;
		snippets.push({ key, source: s.slice(nodes[0].start, nodes[nodes.length - 1].end) });
		// Rendered through a plain `const` (`s0`, declared once every snippet is known): an identifier
		// callee is a direct call, where the prop `ixirSnippet0()` is a `$.snippet` block — a BranchManager
		// and two effects per render tag. A snippet prop is an init value, never a getter, so one read
		// at init is the value.
		return `{@render s${snippets.length - 1}()}`;
	};
	/** An attribute's value as a JS expression; `dynamic` when it reads a call-site expression. */
	const value = (attr: Node): { js: string; dynamic?: boolean } => {
		if (attr.value === true) return { js: 'true' };
		const parts: Node[] = Array.isArray(attr.value) ? attr.value : [attr.value];
		if (parts.length === 1 && parts[0].type === 'ExpressionTag') {
			return { js: prop(parts[0].expression), dynamic: true };
		}
		if (parts.every((p) => p.type === 'Text')) {
			return { js: JSON.stringify(parts.map((p) => p.data).join('')) };
		}
		const segments = parts.map((p) =>
			p.type === 'Text'
				? p.data.replace(/[`\\$]/g, (c: string) => `\\${c}`)
				: `\${${prop(p.expression)} ?? ''}`
		);
		return { js: `\`${segments.join('')}\``, dynamic: true };
	};
	const rest = (attrs: Node[]) => {
		if (!attrs.length) return 'none';
		const entries = attrs.map((a) => ({ ...value(a), key: JSON.stringify(a.name) }));
		const object = `{ ${entries.map((e) => `${e.key}: ${e.js}`).join(', ')} }`;
		if (entries.some((e) => e.dynamic)) return `() => (${object})`;
		const name = `r${hoisted.length}`;
		hoisted.push(`const ${name} = () => (${object});`);
		return name;
	};
	const checkPart = (tag: Node, spec?: Spec) => {
		for (const a of tag.attributes) {
			if (a.type === 'BindDirective' && spec?.bind?.includes(a.name)) continue;
			if (a.type !== 'Attribute') throw new Abort(`<${tag.name}> uses ${a.type}`);
			if (a.name === 'children') throw new Abort(`<${tag.name}> passes \`children\``);
		}
		for (const n of tag.fragment.nodes) {
			if (n.type === 'SnippetBlock') throw new Abort(`<${tag.name}> receives a snippet prop`);
			if (n.type === 'ConstTag') throw new Abort(`<${tag.name}> declares {@const}`);
		}
	};

	/** A `bind:` as `[get, set]` call-site props: a function binding's own pair, else an lvalue's. */
	const bound = (b: Node) => {
		const e = b.expression;
		const at = (n: Node) => code.slice(n.start, n.end);
		const pair =
			e.type === 'SequenceExpression'
				? e.expressions.map(at)
				: [`() => ${at(e)}`, `(v) => (${at(e)} = v)`];
		return `[${pair.map(propSource).join(', ')}]`;
	};

	const fragment = async (nodes: Node[], bond: string) => {
		let out = '';
		for (const n of nodes) out += await child(n, bond);
		return out;
	};
	const child = async (n: Node, bond: string): Promise<string> => {
		if (n.type === 'Text') return code.slice(n.start, n.end);
		if (n.type === 'Comment') return '';
		if (n.type === 'ExpressionTag') return `{${prop(n.expression)}}`;
		// Inlined, an element would render from the generated component, without the importer's
		// scope class; a call-site snippet keeps it scoped.
		if (
			n.type === 'RegularElement' &&
			!ctx.scoped &&
			n.attributes.every((a: Node) => a.type === 'Attribute')
		) {
			const attrs = n.attributes
				.map((a: Node) => (a.value === true ? ` ${a.name}` : ` ${a.name}={${value(a).js}}`))
				.join('');
			if (VOID.test(n.name) || code.slice(n.end - 2, n.end) === '/>') {
				return `<${n.name}${attrs} />`;
			}
			return `<${n.name}${attrs}>${await fragment(n.fragment.nodes, bond)}</${n.name}>`;
		}
		if (n.type === 'Component') {
			const part = await partOf(ctx, n.name);
			if (part && part.manifest === manifest && !part.spec.root) {
				if (opaqueBefore) {
					throw new Abort(`a snippet before <${n.name}> could initialize a part out of order`);
				}
				// A gated part renders its children only while open; fused, they would init regardless.
				if (gated) throw new Abort(`<${n.name}> sits inside a part that renders conditionally`);
				checkPart(n, part.spec);
				used.add(part.spec.recipe);
				const el = `n${calls.length}`;
				const binds = n.attributes.filter((a: Node) => a.type === 'BindDirective');
				const args = [rest(n.attributes.filter((a: Node) => a.type === 'Attribute')), bond];
				if (binds.length) {
					args.push(`{ ${binds.map((b: Node) => `${b.name}: ${bound(b)}`).join(', ')} }`);
					// The `[get, set]` pair is read once, at init, by design: both are closures.
					calls.push('// svelte-ignore state_referenced_locally');
				}
				const call = `${part.spec.recipe}(${args.join(', ')})`;
				if (part.spec.dispatch) {
					const names = [`el: ${el}`, `leaf: ${el}$leaf`, `args: ${el}$args`];
					if (part.spec.gate) names.push(`open: ${el}$open`);
					calls.push(`const { ${names.join(', ')} } = ${call};`);
					return dispatched(el, part.spec, n.fragment.nodes, bond);
				}
				const tag = part.spec.tag;
				if (part.spec.lazy) {
					// Read once by the shipped part; a fused recipe would see it as an attribute.
					if (n.attributes.some((a: Node) => a.name === 'eager')) {
						throw new Abort(`<${n.name}> sets \`eager\``);
					}
					calls.push(`const { el: ${el}, live: ${el}$live } = ${call};`);
					return `<${tag} {...${el}.attrs}>${await deferred(el, n.fragment.nodes, bond)}</${tag}>`;
				}
				calls.push(`const ${el} = ${call};`);
				if (VOID.test(tag)) return `<${tag} {...${el}.attrs} />`;
				return `<${tag} {...${el}.attrs}>${await fragment(n.fragment.nodes, bond)}</${tag}>`;
			}
		}
		return snippet(n);
	};
	/**
	 * `{@render leaf(el, children, args)}` with destructured locals, so the callee is an identifier:
	 * a direct call, no block — what the shipped part writes. Children become a local snippet.
	 */
	const dispatched = async (el: string, spec: Spec, nodes: Node[], bond: string) => {
		if (spec.gate) gated++;
		let children = 'undefined';
		if (!blank(nodes)) {
			// Reserved first, so a nested part's own snippets land after it and keep their names.
			const i = locals.push('') - 1;
			children = `c${i}`;
			const mark = { props: props.length, snippets: snippets.length };
			let body = await fragment(nodes, bond);
			// As in `deferred`: a gated body's inlined call-site expression would be a prop, which a
			// server render evaluates at the call even while the body is closed. Keep it whole.
			if (spec.gate && props.length > mark.props) {
				props.length = mark.props;
				snippets.length = mark.snippets;
				body = await snippet(...nodes);
			}
			locals[i] = `{#snippet ${children}()}${body}{/snippet}`;
		} else if (spec.fallback) {
			children = await fallback(spec.fallback);
		}
		if (spec.gate) gated--;
		const render = `{@render ${el}$leaf(${el}, ${children}, ${el}$args)}`;
		if (!spec.gate) return render;
		const branch = `g${locals.length}`;
		locals.push(`{#snippet ${branch}()}${render}{/snippet}`);
		return `{@render (${el}$open() ? ${branch} : undefined)?.()}`;
	};
	/**
	 * A lazy part's children as a local snippet. The recipe's `live` is undefined when no gate is
	 * needed: the snippet is picked once, at init, and an identifier callee is a direct call (no
	 * block). Otherwise a second snippet renders the children once `live()` holds.
	 */
	const deferred = async (el: string, nodes: Node[], bond: string) => {
		if (blank(nodes)) return '';
		gated++;
		const i = locals.push('') - 1;
		const mark = { props: props.length, snippets: snippets.length };
		let body = await fragment(nodes, bond);
		gated--;
		// A call-site expression inlined here becomes a prop of the generated component, and a
		// server render evaluates its props at the call, before the gate: a closed body would run
		// what it does not render (and throw where unfused it would not). So such a body is kept
		// whole in one call-site snippet, which evaluates only once rendered. A root that sets a
		// literal `open` builds its body at mount, unfused too, and keeps the inlined body.
		if (props.length > mark.props && !startsOpen) {
			props.length = mark.props;
			snippets.length = mark.snippets;
			body = await snippet(...nodes);
		}
		locals[i] = `{#snippet c${i}()}${body}{/snippet}`;
		const gate = `g${locals.length}`;
		locals.push(`{#snippet ${gate}()}{@render (${el}$live() ? c${i} : undefined)?.()}{/snippet}`);
		calls.push(`const ${el}$body = ${el}$live ? ${gate} : c${i};`);
		return `{@render ${el}$body()}`;
	};
	const fallback = async (ref: string) => {
		const [source, name] = ref.split('#') as [string, string | undefined];
		if (!name) throw new Abort(`fallback ${ref} in ${manifest.path} names no export (./file#name)`);
		const file = await resolveFile(ctx, source, manifest.path);
		if (!file) throw new Abort(`cannot resolve fallback ${ref} from ${manifest.path}`);
		ctx.deps.add(file);
		const key = `${file}#${name}`;
		if (!fallbacks.has(key)) fallbacks.set(key, { file, name, local: `f${fallbacks.size}` });
		return fallbacks.get(key)!.local;
	};

	try {
		const spec = rootPart.spec;
		const { input: live = [], once = [] } = spec;
		const own = new Set([...live, ...once]);
		checkPart(root);
		const attr = (name: string) => root.attributes.find((a: Node) => a.name === name);
		const input = [
			...live.map((k) => {
				const a = attr(k);
				return `${k}: ${a ? `() => ${value(a).js}` : 'u'}`;
			}),
			...once.map((k) => {
				const a = attr(k);
				return `${k}: ${a ? value(a).js : 'undefined'}`;
			})
		];
		used.add(spec.recipe);
		const rootRest = rest(root.attributes.filter((a: Node) => !own.has(a.name)));
		// A `once` prop is read at init on purpose (the shipped part `untrack`s the same read).
		if (once.some((k) => attr(k))) calls.push('// svelte-ignore state_referenced_locally');
		// Reserved: the root's call is written once its snippets are known.
		const slot = calls.push('') - 1;
		let template: string;
		if (spec.dispatch) {
			calls.push(
				`const { el: n0e, leaf: n0e$leaf, args: n0e$args${spec.gate ? ', open: n0e$open' : ''} } = n0;`
			);
			template = await dispatched('n0e', spec, root.fragment.nodes, 'n0.bond');
		} else if (spec.element === false) {
			template = await fragment(root.fragment.nodes, 'n0.bond');
		} else {
			template = `<${spec.tag} {...n0.el.attrs}>${await fragment(root.fragment.nodes, 'n0.bond')}</${spec.tag}>`;
		}
		// The fourth argument tells the root whether anything below can read its contexts: a unit
		// with no snippet has no descendant but fused parts, which take the bond directly.
		calls[slot] =
			`const n0 = ${spec.recipe}(id, { ${input.join(', ')} }, ${rootRest}, ${snippets.length ? 'OPAQUE' : 'SEALED'});`;
		const recipes = await resolveFile(ctx, manifest.recipes, manifest.path);
		if (!recipes) throw new Abort(`cannot resolve ${manifest.recipes} from ${manifest.path}`);
		ctx.deps.add(recipes);
		const sideEffects: string[] = [];
		for (const source of manifest.imports ?? []) {
			const file = await resolveFile(ctx, source, manifest.path);
			if (!file) throw new Abort(`cannot resolve ${source} from ${manifest.path}`);
			sideEffects.push(`\timport ${JSON.stringify(file)};`);
		}
		for (const { file, name, local } of fallbacks.values()) {
			sideEffects.push(`\timport { ${name} as ${local} } from ${JSON.stringify(file)};`);
		}
		const module = [
			'<script module>',
			...sideEffects,
			`\timport { ${[...used].join(', ')} } from ${JSON.stringify(recipes)};`,
			'\tconst NONE = {};',
			'\tconst none = () => NONE;',
			'\tconst u = () => undefined;',
			'\tconst OPAQUE = { snippets: true };',
			'\tconst SEALED = { snippets: false };',
			...hoisted.map((h) => `\t${h}`),
			'</script>',
			'',
			'<script>',
			// Destructured by name: a whole `$props()` object is a `rest_props` proxy per unit on the
			// client and an object-rest copy on the server, and the module only ever reads its keys.
			// A snippet prop is an init value, never a getter, so one read is the value; it is aliased
			// to a plain `const` because a callee that is a prop binding compiles to a `$.snippet` block.
			// Emitted even when empty: a module with no rune compiles in legacy mode (a static `<Button>`
			// with `"id": false` has no `$props.id()` either).
			`\tlet { ${[...props, ...snippets].map((x) => x.key).join(', ')} } = $props();`,
			...(snippets.length
				? [
						'\t// svelte-ignore state_referenced_locally',
						`\tconst ${snippets.map((sn, i) => `s${i} = ${sn.key}`).join(', ')};`
					]
				: []),
			// `$props.id()` writes a hydration marker on the server: only a root that derives ids pays it.
			spec.id === false ? "\tconst id = '';" : '\tconst id = $props.id();',
			...calls.map((c) => `\t${c}`),
			'</script>',
			'',
			template,
			...locals,
			''
		].join('\n');
		return { module, props, snippets };
	} catch (error) {
		if (error instanceof Abort) return { reason: error.message };
		throw error;
	}
}

/**
 * Whether a node handed to a snippet is safe in an ordered family: it renders no component the
 * manifest does not declare `inert`, and no `{@render}` / `<svelte:component>` that could.
 */
async function inert(ctx: Context, manifest: Manifest, node: Node) {
	const found: Node[] = [];
	let dynamic = false;
	const walk = (n: Node) => {
		if (Array.isArray(n)) return n.forEach(walk);
		if (!n || typeof n !== 'object') return;
		if (n.type === 'Component') found.push(n);
		if (n.type === 'RenderTag' || n.type === 'SvelteComponent' || n.type === 'SvelteSelf') {
			dynamic = true;
		}
		for (const key in n) if (key !== 'type') walk(n[key]);
	};
	walk(node);
	if (dynamic) return false;
	const root = dirname(manifest.path);
	for (const c of found) {
		const target = await resolveTag(ctx, c.name);
		if (target.kind !== 'static' || !target.file) return false;
		if (!(manifest.inert ?? []).includes(posix(relative(root, target.file)))) return false;
	}
	return true;
}

/**
 * The fusion manifest entry for a tag: the `.svelte` file it resolves to, looked up in the nearest
 * ancestor `fuse.json` by its path relative to that manifest (a family's parts may sit in
 * sub-folders: `row/datagrid-row.svelte`).
 */
function partOf(ctx: Context, name: string): Promise<Part | null> {
	let hit = ctx.parts.get(name);
	if (!hit) ctx.parts.set(name, (hit = findPart(ctx, name)));
	return hit;
}

async function findPart(ctx: Context, name: string): Promise<Part | null> {
	const target = await resolveTag(ctx, name);
	if (target.kind !== 'static' || !target.file) return null;
	let dir = dirname(target.file);
	for (let depth = 0; depth < 3; depth++, dir = dirname(dir)) {
		const manifest = await manifestFor(ctx, dir);
		if (!manifest) continue;
		const spec = manifest.parts[posix(relative(dir, target.file))];
		return spec ? { manifest, spec } : null;
	}
	return null;
}

const manifests = new Map<string, { mtime: number; manifest: Manifest }>();
async function manifestFor(ctx: Context, dir: string): Promise<Manifest | null> {
	const path = join(dir, 'fuse.json');
	let mtime: number;
	try {
		mtime = (await stat(path)).mtimeMs;
	} catch {
		return null;
	}
	ctx.deps.add(path);
	const hit = manifests.get(path);
	if (hit?.mtime === mtime) return hit.manifest;
	const manifest: Manifest = { ...JSON.parse(await readFile(path, 'utf8')), path };
	manifests.set(path, { mtime, manifest });
	return manifest;
}

const posix = (path: string) => path.split(sep).join('/');

// ─── Resolution ─────────────────────────────────────────────────────────────────────────────────

function importsOf(ast: Node) {
	const imports = new Map<string, { source: string; imported: string }>();
	for (const script of [ast.module, ast.instance]) {
		for (const s of script?.content.body ?? []) {
			if (s.type !== 'ImportDeclaration' || s.importKind === 'type') continue;
			for (const sp of s.specifiers) {
				if (sp.importKind === 'type') continue;
				const imported =
					sp.type === 'ImportNamespaceSpecifier'
						? '*'
						: sp.type === 'ImportDefaultSpecifier'
							? 'default'
							: nameOf(sp.imported);
				imports.set(sp.local.name, { source: s.source.value, imported });
			}
		}
	}
	return imports;
}

/** `{ kind: 'static', file? }` or `{ kind: 'none', reason }` for a tag name, memoized per file. */
function resolveTag(ctx: Context, name: string): Promise<Resolved> {
	let hit = ctx.tags.get(name);
	if (!hit) {
		hit = (async () => {
			const none = (reason: string) => ({ kind: 'none' as const, reason });
			const [root, ...members] = name.split('.') as [string, ...string[]];
			const imp = ctx.imports.get(root);
			// ponytail: a name declared ANYWHERE in the template or instance script blocks every tag
			// on it, not just the ones in that scope. Conservative; templates rarely reuse an import's name.
			if (!imp) return none(`${root} is not an import`);
			if (ctx.shadowed.has(root)) return none(`the component redeclares ${root}`);
			const from = await resolveFile(ctx, imp.source, ctx.importer);
			if (!from) return none(`cannot resolve ${imp.source}`);
			let target: Target | null =
				imp.imported === '*'
					? { kind: 'namespace', id: from }
					: await resolveExport(ctx, from, imp.imported);
			for (const member of members) {
				target = target?.kind === 'namespace' ? await resolveExport(ctx, target.id, member) : null;
			}
			return target?.kind === 'static'
				? target
				: none(`${name} is not a provably immutable export`);
		})();
		ctx.tags.set(name, hit);
	}
	return hit;
}

/** Every component tag, in document order, and every name the template itself declares. */
function collect(node: Node, tags: Node[], shadowed: Set<string>): void {
	if (Array.isArray(node)) return node.forEach((n) => collect(n, tags, shadowed));
	if (!node || typeof node !== 'object') return;
	if (node.type === 'Component') tags.push(node);
	const declares =
		node.type === 'EachBlock'
			? [node.context, node.index]
			: node.type === 'SnippetBlock'
				? [node.expression, node.parameters]
				: node.type === 'ConstTag'
					? [node.declaration]
					: node.type === 'AwaitBlock'
						? [node.value, node.error]
						: node.type === 'LetDirective'
							? [node.name]
							: [];
	for (const d of declares) identifiers(d, shadowed);
	for (const key in node) if (key !== 'type') collect(node[key], tags, shadowed);
}

/** Over-collects (a default value's identifiers too): that only ever skips a rewrite. */
function identifiers(node: Node, out: Set<string>): void {
	if (typeof node === 'string') {
		out.add(node.split('.')[0]!);
		return;
	}
	if (Array.isArray(node)) return node.forEach((n) => identifiers(n, out));
	if (!node || typeof node !== 'object') return;
	if (node.type === 'Identifier') out.add(node.name);
	for (const key in node) if (key !== 'type') identifiers(node[key], out);
}

/**
 * What `name` is in the module at `id`: a namespace, a static binding (`file` when it is a
 * `.svelte` default), or `null` (mutable, missing, unprovable). Follows named re-exports,
 * `export *` and re-exported imports, with a cycle guard.
 */
async function resolveExport(
	ctx: Context,
	id: string,
	name: string,
	guard = new Set<string>()
): Promise<Target | null> {
	const key = `${id}#${name}`;
	if (guard.has(key)) return null;
	guard.add(key);
	if (id.endsWith('.svelte') && name === 'default') return { kind: 'static', file: id };
	const body = await moduleBody(ctx, id);
	if (!body) return null;
	const stars: string[] = [];
	for (const s of body) {
		if (s.exportKind === 'type') continue;
		if (s.type === 'ExportAllDeclaration') {
			if (!s.exported) stars.push(s.source.value);
			else if (nameOf(s.exported) === name) return namespace(ctx, s.source.value, id);
		} else if (s.type === 'ExportDefaultDeclaration') {
			if (name === 'default') return { kind: 'static' };
		} else if (s.type === 'ExportNamedDeclaration') {
			if (s.declaration) {
				if (declared(s.declaration).includes(name)) return immutable(s.declaration);
				continue;
			}
			for (const sp of s.specifiers) {
				if (sp.exportKind === 'type' || nameOf(sp.exported) !== name) continue;
				const local = nameOf(sp.local);
				if (s.source) {
					const from = await resolveFile(ctx, s.source.value, id);
					return from ? resolveExport(ctx, from, local, guard) : null;
				}
				return resolveLocal(ctx, body, id, local, guard);
			}
		}
	}
	if (name === 'default') return null;
	for (const source of stars) {
		const from = await resolveFile(ctx, source, id);
		const found = from && (await resolveExport(ctx, from, name, guard));
		if (found) return found;
	}
	return null;
}

/** `export { X }` where X is declared or imported in the same module. */
async function resolveLocal(
	ctx: Context,
	body: Node[],
	id: string,
	local: string,
	guard: Set<string>
): Promise<Target | null> {
	for (const s of body) {
		if (s.type === 'ImportDeclaration') {
			for (const sp of s.specifiers) {
				if (sp.local.name !== local) continue;
				if (sp.type === 'ImportNamespaceSpecifier') return namespace(ctx, s.source.value, id);
				const from = await resolveFile(ctx, s.source.value, id);
				const imported = sp.type === 'ImportDefaultSpecifier' ? 'default' : nameOf(sp.imported);
				return from ? resolveExport(ctx, from, imported, guard) : null;
			}
		}
		const decl = s.type === 'ExportNamedDeclaration' ? s.declaration : s;
		if (decl && declared(decl).includes(local)) return immutable(decl);
	}
	return null;
}

const immutable = (decl: Node): Target | null =>
	decl.kind === 'let' || decl.kind === 'var' ? null : { kind: 'static' };

async function namespace(ctx: Context, source: string, importer: string): Promise<Target | null> {
	const id = await resolveFile(ctx, source, importer);
	return id ? { kind: 'namespace', id } : null;
}

function declared(decl: Node): string[] {
	if (decl.type === 'VariableDeclaration') return decl.declarations.map((d: Node) => d.id.name);
	if (decl.type === 'FunctionDeclaration' || decl.type === 'ClassDeclaration') {
		return [decl.id?.name];
	}
	return [];
}

const nameOf = (node: Node): string => node.name ?? node.value;

function resolveFile(ctx: Context, source: string, importer: string) {
	const key = `${importer}\0${source}`;
	let hit = ctx.files.get(key);
	if (!hit) {
		hit = ctx.resolve(source, importer).then((resolved) => {
			const id = resolved?.split('?')[0];
			return id && id.startsWith('/') ? id : undefined;
		});
		ctx.files.set(key, hit);
	}
	return hit;
}

const bodies = new Map<string, { mtime: number; body: Node[] | null }>();
/** A module's top-level statements, cached by mtime so a dev-server edit to a barrel is seen. */
async function moduleBody(ctx: Context, id: string): Promise<Node[] | null> {
	let mtime: number;
	try {
		mtime = (await stat(id)).mtimeMs;
	} catch {
		return null;
	}
	ctx.deps.add(id);
	const hit = bodies.get(id);
	if (hit?.mtime === mtime) return hit.body;
	let body: Node[] | null = null;
	try {
		const src = await readFile(id, 'utf8');
		// Svelte's parser already reads TypeScript; a barrel is parsed as a module script's body.
		const ast = (
			id.endsWith('.svelte')
				? parse(src, { modern: true })
				: parse(`<script module lang="ts">${src}</script>`, { modern: true })
		) as Node;
		body = ast.module?.content.body ?? [];
	} catch {
		body = null;
	}
	bodies.set(id, { mtime, body });
	return body;
}

/** No content: only comments and whitespace. */
const blank = (nodes: Node[]) =>
	nodes.every((n) => n.type === 'Comment' || (n.type === 'Text' && !n.data.trim()));

function freeName(code: string, base: string) {
	let name = base;
	// `\b` misses a boundary after a trailing `$`, so it would hand back a taken `Card$Root$`.
	while (new RegExp(`(?<![\\w$])${name.replaceAll('$', '\\$')}(?![\\w$])`).test(code)) name += '$';
	return name;
}

const lineOf = (code: string, index: number) => code.slice(0, index).split('\n').length;
