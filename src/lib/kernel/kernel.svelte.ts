/**
 * `Kernel` — the element seam, redesigned around what a written part needs.
 *
 * The same `Kernel.xxx` surface, a different contract underneath. The previous Kernel *discovered*
 * what a part was — plan, node, two lanes, an Atom to project capabilities onto, a registry to
 * find it by role — and paid for that discovery per part per render (30 frames, 14–18 objects
 * for one attribute object; `docs/research/whiteboard-2026-08.md`). This one is handed the facts:
 * the preset key, the base class, the part's own attributes and handlers, and — only when a part
 * has a reason — a renderer or motion. It keeps everything a consumer can observe:
 *
 * - presentation precedence `preset → variants → consumer class`, tailwind-merged, `$preset`, the
 *   default border, the memo;
 * - attribute merge semantics: the consumer's handler composes with the part's (consumer first,
 *   part skipped on `defaultPrevented`), `class`/`style`/aria token lists merge;
 * - the render leaves for a part that needs them — transition leaves, `HtmlElement` for a driver,
 *   a custom renderer through `base` — at the same hydration-anchor cost as before;
 * - DEV diagnostics on the merge.
 *
 * A plain part spreads `el.attrs` on its own literal tag. A rich part binds its leaf ONCE in the
 * script and renders it by name:
 *
 *     const leaf = Kernel.render(el);
 *     {@render leaf(el, children)}
 *
 * The identifier form compiles to a direct call on both platforms — no snippet block, no branch,
 * no hydration anchor. The inline `{@render Kernel.render(el)(…)}` form is a `snippet()` block
 * with an anchor, because the compiler must assume a call expression can change. The leaf is
 * decided once at init anyway (tag, renderer, motion), so binding it once loses nothing and
 * makes a dispatching part cost exactly what a literal one does.
 *
 * Resolution — `element()`, the handle, the memo — lives in `./resolve/element.svelte.ts`; this
 * module adds the render half and installs `HtmlElement` as the fallback renderer there.
 */
import type { Snippet } from 'svelte';
import { HtmlElement } from '$ixirjs/ui/kernel/element';
import { claimId, compose, context, id, type KernelContext } from './context';
import { element, Handle, setFallbackRenderer, type KernelElement } from './resolve/element.svelte';
import { branchForMode, listBranch, targetBranch, voidBranch } from './element-render.svelte';
import type { ElementBody } from './render/element-branches.svelte';

export type { ElementSpec, KernelElement } from './resolve/element.svelte';

setFallbackRenderer(HtmlElement);

// ─── Render ────────────────────────────────────────────────────────────────────────────────────

type Branch = Snippet<[view: KernelElement, body?: ElementBody, arg?: unknown]>;

const VOID_TAGS = new Set([
	'area',
	'base',
	'br',
	'col',
	'embed',
	'hr',
	'img',
	'input',
	'link',
	'meta',
	'source',
	'track',
	'wbr'
]);

/** The leaf a rich part renders — bind it once: `const leaf = Kernel.render(el)`, then `{@render leaf(el, children, arg)}`. */
function render(el: KernelElement): Branch {
	const mode = el.mode();
	// Specialize the common list tag without widening the public RenderMode union. Arbitrary tags
	// and transitioning lists keep their existing fallback. Selection is init-only, never Bond state.
	if (mode === 'dynamic' && el instanceof Handle) {
		const tag = el.tag();
		if (tag === 'li') return listBranch as unknown as Branch;
		// Picked from the init tag: a part retagged later between void and non-void keeps this leaf.
		if (VOID_TAGS.has(tag)) return voidBranch as unknown as Branch;
	}
	if (mode === 'renderer' && el instanceof Handle && el.renderTarget().kind === 'snippet')
		return targetBranch as unknown as Branch;
	return branchForMode(mode) as unknown as Branch;
}

export type { KernelContext };

export const Kernel = Object.freeze({ element, render, context, id, claimId, compose });
