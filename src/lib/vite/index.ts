/**
 * `@ixirjs/ui/vite` — the `ixir()` Vite plugin: call-site optimizations, each switched and scoped in
 * config. Node-only; nothing in the component entry points imports it.
 *
 * `staticParts` (default ON) — `<Card.Root>` becomes a static call site. A member-expression tag
 * compiles to a DYNAMIC component (client: a `$.component` block; server: an `if (Card.Root)` branch
 * with its own hydration anchors); a local `const` alias compiles to a direct call. Namespace vs
 * direct measured card mount −20…−30%, −6 anchors (`perf-vs-shadcn-2026-08.md` §18).
 *
 * `fuse` (default OFF) — a static fusion unit (`<Card.Root>…`, `<DataGrid.Row>…`,
 * `<AccordionItem.Root>…`, `<Tree.Root>…`, `<Input.Root>…`, `<Button>…` and every family that ships a
 * `fuse.json`) becomes ONE generated component that calls every part's recipe (the
 * functions the shipped parts call) and renders their elements, or their leaves, in one template. Card measured SSR −35%, mount −52%, hydrate −45%, heap
 * −54% against shadcn. Off by default because it changes server output: a fused Card root knows
 * its title before it renders, so `aria-labelledby` is in the SSR HTML.
 *
 * Both only act on what they can PROVE: a tag's root must be an import that resolves, through any
 * chain of imports and re-exports, to an immutable export — a `.svelte` default, a `const`, a
 * function or class, or a member of an ES module namespace. Fusion additionally needs the family to
 * ship a `fuse.json` (nearest ancestor of the part files), and a unit with no spread, directive,
 * `bind:` (unless the part's manifest declares it), attachment, named snippet or `{@const}` on a part. Anything else is left as written;
 * `debug` reports each decision and its reason.
 */
import { readFile } from 'node:fs/promises';
import MagicString from 'magic-string';
import { createFilter, type FilterPattern, type Plugin } from 'vite';
import { callerOf, transform, VIRTUAL, type Resolve } from './transform.js';

/** Scopes one optimization to some files. Both default to every file the plugin transforms. */
export interface IxirScope {
	include?: FilterPattern;
	exclude?: FilterPattern;
}

export interface IxirFuseOptions extends IxirScope {
	/** Only fuse these families (`fuse.json` `family`), e.g. `['card']`. Default: every family. */
	families?: string[];
}

/** One decision, reported through `debug`. */
export interface IxirNote {
	optimization: 'staticParts' | 'fuse';
	tag: string;
	file: string;
	line: number;
	applied: boolean;
	reason?: string;
}

export interface IxirOptions extends IxirScope {
	/** `<Card.Root>` → a static call site. Default `true`. */
	staticParts?: boolean | IxirScope;
	/** A static fusion unit → one generated component. Changes SSR output. Default `false`. */
	fuse?: boolean | IxirFuseOptions;
	/** `true` logs every applied and skipped optimization with its reason; a function receives them. */
	debug?: boolean | ((note: IxirNote) => void);
}

/** The plugin. List it BEFORE `sveltekit()` / `svelte()` — it must see the raw source. */
export function ixir(options: IxirOptions = {}): Plugin {
	const files = createFilter(options.include ?? /\.svelte$/, options.exclude);
	const staticParts = scope(options.staticParts ?? true);
	const fuse = scope(options.fuse ?? false);
	const families =
		typeof options.fuse === 'object' && options.fuse.families
			? new Set(options.fuse.families)
			: undefined;
	const report =
		typeof options.debug === 'function'
			? options.debug
			: options.debug
				? (note: IxirNote) =>
						console.info(
							`[ixir] ${note.optimization} ${note.applied ? 'applied' : 'skipped'} <${note.tag}> ${note.file}:${note.line}${note.reason ? ` — ${note.reason}` : ''}`
						)
				: undefined;
	// Generated modules by id, and which ids each caller produced last — so a regeneration drops
	// the ids it no longer emits instead of serving them forever.
	const generated = new Map<string, string>();
	const byCaller = new Map<string, Set<string>>();

	const run = async (code: string, id: string, resolve: Resolve) => {
		const result = await transform(code, id, resolve, {
			staticParts: !!staticParts?.(id),
			fuse: fuse?.(id) ? { families } : false
		});
		if (!result) return;
		for (const old of byCaller.get(id) ?? []) if (!result.modules.has(old)) generated.delete(old);
		byCaller.set(id, new Set(result.modules.keys()));
		for (const [vid, src] of result.modules) generated.set(vid, src);
		return result;
	};

	return {
		name: 'ixir',
		enforce: 'pre',
		resolveId: (id) => (id.startsWith(VIRTUAL) ? id : undefined),
		async load(id) {
			if (!id.startsWith(VIRTUAL)) return;
			// A miss is a fused module requested before its caller was transformed in this process —
			// a restarted dev server serving a cached page. The id names its caller; regenerate.
			if (!generated.has(id)) {
				const caller = callerOf(id);
				const code = caller && (await readFile(caller, 'utf8').catch(() => undefined));
				if (caller && code) {
					await run(code, caller, async (s, from) => (await this.resolve(s, from))?.id);
				}
			}
			const code = generated.get(id);
			if (code === undefined) this.error(`ixir: ${id} is no longer produced by its caller`);
			// An identity map that carries its own content: devtools show the generated component,
			// and Vite does not go looking on disk for a file that only exists in memory.
			const map = new MagicString(code).generateMap({
				hires: true,
				source: id,
				includeContent: true
			});
			return { code, map };
		},
		async transform(code, id) {
			if (id.startsWith(VIRTUAL) || !id.endsWith('.svelte') || !files(id)) return;
			const result = await run(code, id, async (s, from) => (await this.resolve(s, from))?.id);
			if (!result) return;
			for (const dep of result.deps) this.addWatchFile(dep);
			if (report) result.notes.forEach(report);
			return result.code === code ? undefined : { code: result.code, map: result.map };
		}
	};
}

/** `true`/`false`/`{ include, exclude }` → a file filter, or `null` when off. */
function scope(value: boolean | IxirScope) {
	if (!value) return null;
	const o = value === true ? {} : value;
	return createFilter(o.include, o.exclude);
}
