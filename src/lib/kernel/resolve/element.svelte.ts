/**
 * `element()` — how a part resolves: preset, variants, class merge, attrs, motion layers, render
 * mode. The rendering half (`Kernel.render`) and the `Kernel` object live in `../kernel.svelte.ts`.
 *
 * Split so `HtmlElement` can resolve through `element()` itself: this module must never import it,
 * or the two form a cycle. The renderer a part with no `base` falls back to is installed instead.
 */
import { untrack, type Component } from 'svelte';
import { BROWSER, DEV } from 'esm-env';
import type { ClassValue } from 'svelte/elements';
import type {
	Motion,
	Preset,
	PresetEntry,
	PresetEntryRecord,
	PresetLike,
	PresetModuleName,
	PresetRender
} from '$ixirjs/ui/preset';
import { getPreset } from '$ixirjs/ui/preset/context.svelte';
import {
	useElementMotion,
	type ElementMotion,
	type ElementMotionOptions
} from '$ixirjs/ui/kernel/element/use-element-motion.svelte';
import {
	mergeSpreadProps,
	mergeSpreadPropsInto,
	EMPTY as EMPTY_SHARED
} from '$ixirjs/ui/kernel/merge';
import { isKernelContextHandle, USER_LAYER, type KernelContext } from '../context';
import { mergeClassesWithPreset, withConsumerClass, containsPlaceholder } from './classes';
import { resolvePreset as toRecord, preparePresetEntry, type PreparedPresetEntry } from './preset';
import { mergeVariants, resolveLocalVariants, unwrapVariantDef } from './variants';
import { resolveConsumedVariantKeys, resolvePresetLayer } from './resolvers';
import { simpleRecord } from './default-record';
import { extractMotion, hasMotion, resolveMotionLayers } from './motion';
import { PRESET_SKIP } from './constants';
import { renderMode, type RenderMode } from '../render/render-mode';
import { KERNEL_PROP_NAMES } from '../render/kernel-props';
import {
	resolveRendererComponent,
	resolveRendererProps,
	resolveRenderTarget,
	type RenderTarget
} from '../render/render-target';
import SnippetAdapter from '../snippet.svelte';
import type { LeafAttrs } from '../types';

// `HtmlElement`, installed by `kernel.svelte.ts`: a static import would be a cycle, since
// `HtmlElement` calls `element()`. Read only from `renderTarget()`/`renderer()`, which only the
// render layer reaches — through `kernel.svelte.ts`, after the install.
let fallbackRenderer: Component;
/** @internal */
export function setFallbackRenderer(component: Component): void {
	fallbackRenderer = component;
}

// ─── Element ───────────────────────────────────────────────────────────────────────────────────

export type ElementSpec = {
	/** Preset key this part resolves under (`'card.header'`); omitted, only a consumer `preset` applies. */
	preset?: PresetModuleName | undefined;
	/** The part's base classes. `border-border` is supplied when nothing sets a border. */
	class: string;
	/**
	 * The tag, for `Kernel.render`, decided once at init. A string is the part's own; a THUNK —
	 * `as: () => props.as` — lets the consumer choose (their `as`, else the preset's `render.as`,
	 * else the part's own). `div`/`h3`/`button` take a literal leaf, any other tag the
	 * `<svelte:element>` leaf (+2 hydration anchors). A literal-element part does not need either.
	 */
	as?: string | (() => string | undefined);
	/**
	 * The part's OWN attributes and handlers. A THUNK is read inside the memo, so state reads are
	 * tracked (the datagrid cell, whose attrs depend on a per-instance Bond read). A plain object —
	 * `{ role: 'gridcell' }` — is a part that owns no state to track; it is used as-is, with no
	 * client `$derived` wrapping it.
	 */
	attrs?: Record<string, unknown> | (() => Record<string, unknown>);
	/**
	 * Handed to function-form preset entries and variant resolvers. A `KernelContext<T>` HANDLE
	 * (what `Kernel.context()` returns) is resolved lazily: `.get()` is called at init only if
	 * something will actually read the Bond (a function-form preset entry, a layer, variantProps,
	 * preset variants/compounds, a consumer `variants`/`preset` prop, or `oninit`) — see
	 * `resolveState`. A part whose only use of the Bond was `state: XContext.get()` can pass the
	 * handle itself and skip the context read entirely (L4).
	 */
	state?: unknown | KernelContext<unknown>;
	/** Props that select preset variants without reaching the DOM. */
	variantProps?: () => Record<string, unknown>;
	/** A per-instance preset layer (`presets.root` on a root): its `class` and `attrs` apply after the preset. */
	layer?: () => PresetLike | undefined;
	/** A renderer to escalate to (`base`); the part then renders through `Kernel.render`. */
	base?: () => unknown;
	/** Transitions or an `animate` driver; the part then renders through `Kernel.render`. */
	motion?: () => Motion<never> | null | undefined;
	/** The part's built-in motion: the lowest layer, replaced per phase by a preset or the consumer. */
	defaultMotion?: () => Motion<never> | null | undefined;
	/**
	 * This part's element stays mounted for the component's lifetime.
	 *
	 * Overlay surfaces are the shape: they hide by attribute, never by `{#if}`. Svelte runs an
	 * out-transition only when a node is REMOVED, so an `exit` resolved onto such an element is dead
	 * — it reaches a transition leaf and then never fires. DEV says so; nothing else reads this.
	 */
	persistent?: boolean;
	/** `false` drops the default `border-border` class. `SvgElement` sets it: SVG draws no CSS border. */
	border?: boolean;
};

export type KernelElement = {
	/**
	 * Every attribute the element spreads, `class` included. One memoized object per resolution.
	 * Typed as `LeafAttrs` so a literal tag accepts it (an element spread carrying attachment symbols
	 * must type every symbol-keyed value as an attachment).
	 */
	readonly attrs: LeafAttrs;
	// The view a render leaf reads — the same contract the leaves already have.
	tag(): string;
	spread(): Record<string | symbol, unknown>;
	class(): string;
	/** Attributes without `class` — what the escalation leaves hand a renderer. */
	attributes(): Record<string | symbol, unknown>;
	motion(): ElementMotion<never> | undefined;
	resolvedMotion(): object;
	renderer(): { component: unknown; props: Record<string, unknown> };
	mode(): RenderMode;
};

const NO_MOTION: object = Object.freeze({});

/**
 * L4: a context handle in `spec.state` costs a `getContext` only when something will read it.
 * `needsState` is decided once at init from facts already known then (see `element()`); a static
 * preset entry with no layer/variantProps/variants/consumer-variants/live-preset/oninit never
 * touches context, so a part like `Card.Header` (`state: CardContext`) makes zero context reads.
 */
function resolveState(spec: ElementSpec, needsState: boolean): unknown {
	const raw = spec.state;
	return isKernelContextHandle(raw) ? (needsState ? raw.get() : undefined) : raw;
}

/**
 * The consumer's element attributes: everything that is not a Kernel prop and not a variant
 * selector (`tone="hot"` selects a class; it is not an attribute). `class` is merged apart.
 */
function consumerAttrs(
	props: Record<string, unknown>,
	consumed: ReadonlySet<string> | undefined
): Record<string | symbol, unknown> {
	// ONE `Reflect.ownKeys`, not a `for…in` plus `Object.getOwnPropertySymbols`. Both walk a props
	// PROXY, whose `ownKeys` trap is not free: it was 7.1% of self time on the broad-update profile
	// (`bench-vs-profile --broad`, §18) and this function 20%, on a change that only touches `class`.
	// `Reflect.ownKeys` returns strings and symbols in one pass and keeps the same order.
	let out: Record<string | symbol, unknown> | undefined;
	if (!BROWSER) {
		// The server's `rest_props` is a plain object, and symbol-keyed props (attachments) never
		// render there, so `for…in` walks it with no key array at all.
		for (const key in props) {
			if (KERNEL_PROP_NAMES.has(key) || consumed?.has(key)) {
				if (key !== 'part' || typeof props[key] !== 'string') continue;
			}
			(out ??= {})[key] = props[key];
		}
		return out ?? EMPTY_SHARED;
	}
	for (const key of Reflect.ownKeys(props)) {
		if (typeof key === 'symbol') {
			(out ??= {})[key as unknown as string] = (props as Record<symbol, unknown>)[key];
			continue;
		}
		if (KERNEL_PROP_NAMES.has(key) || consumed?.has(key)) {
			// `part` is the one Kernel prop that is ALSO an HTML attribute (CSS shadow parts). A
			// string is the attribute and is forwarded unchanged; anything else is the seam's own.
			if (key !== 'part' || typeof props[key] !== 'string') continue;
		}
		(out ??= {})[key] = props[key];
	}
	return out ?? EMPTY_SHARED;
}

/**
 * The consumer's `presetLayer`, when it adds anything over the part's own layer. A part that already
 * forwards the prop as its `layer` (`layer: () => restProps.presetLayer`) hands the same reference,
 * which must not apply twice.
 */
function consumerLayerOf(
	partLayer: PresetLike | undefined,
	consumer: Record<string, unknown> | undefined
): PresetLike | undefined {
	const layer = consumer?.presetLayer as PresetLike | undefined;
	return layer === partLayer ? undefined : layer;
}

/**
 * The DOM attributes a resolved variant publishes (`{ class: 'is-primary', 'data-variant': 'primary' }`).
 * `resolveVariants` spreads them flat beside `class`/`motion`, so they are lifted by exclusion with
 * the variant's skip sets. `undefined` when the variant set none.
 */
function variantAttributes(variant: Record<string, unknown>): Record<string, unknown> | undefined {
	let out: Record<string, unknown> | undefined;
	for (const key in variant) {
		if (PRESET_SKIP.has(key)) continue;
		(out ??= {})[key] = variant[key];
	}
	return out;
}

// ─── Module-level caches (L6) ──────────────────────────────────────────────────────────────────
//
// A component instance lives for one render on the server, so every closure `element()` allocated
// per part — `entryFor`, `staticRecord`, `resolve`, `ownMerged`, the init-scan closure, the
// `ownAttrs` wrapper — was garbage immediately (GC was 30% of the SSR CPU profile on card-direct).
// These caches and the module-level helpers below let `element()` allocate one `Handle` (plus, on
// the client, its `$derived`s) instead of a closure per field.

/** `staticBase` (L1's frozen `{class, ...attrs}` reference) shared across every instance AND every
 * render for one (preset record, part base class, border) triple. Keyed on the record's identity — the
 * shipped `defaultPreset` factories return a reference-stable record — then on `spec.class`, a
 * module literal string. A function entry that yields a fresh record each call simply misses the
 * `WeakMap` and falls back to allocating, same as before this cache existed. */
const staticBaseCache = new WeakMap<
	PresetEntryRecord,
	Map<string, Record<string | symbol, unknown>>
>();
/** `userBase` (`[spec.class, '$preset']`) shared across every instance built from the same call
 * site. Bounded so a pathological caller minting fresh `spec.class` strings can't grow it forever
 * — on overflow it just allocates, same as before. */
const USER_BASE_CACHE_LIMIT = 512;
const userBaseCache = new Map<string, readonly string[]>();

function getUserBase(klass: string): readonly string[] {
	const hit = userBaseCache.get(klass);
	if (hit) return hit;
	const built: readonly string[] = [klass, '$preset'];
	if (userBaseCache.size < USER_BASE_CACHE_LIMIT) userBaseCache.set(klass, built);
	return built;
}

function getStaticBase(
	recordValue: PresetEntryRecord,
	klass: string,
	userBase: readonly string[],
	border: boolean
): Record<string | symbol, unknown> {
	let byClass = staticBaseCache.get(recordValue);
	if (!byClass) staticBaseCache.set(recordValue, (byClass = new Map()));
	// A NUL prefix cannot occur in a class string, so a borderless base never collides.
	const key = border ? klass : `\0${klass}`;
	const hit = byClass.get(key);
	if (hit) return hit;
	const built = Object.freeze({
		class: mergeClassesWithPreset(userBase, recordValue.class, undefined, border),
		...(recordValue.attrs as Record<string, unknown> | undefined)
	});
	byClass.set(key, built);
	return built;
}

/** Hoisted from a per-`element()`-call closure: no captured `installed`, called with it instead. */
function entryFor(
	installed: Partial<Preset> | undefined,
	key: PresetModuleName | undefined
): PresetEntry | undefined {
	return key === undefined ? undefined : installed?.[key];
}

/** What a part resolves to when no preset entry exists for it (no preset installed, or no key):
 * the same output as no record at all, but a static one — so such a part takes the static lane. */
const NO_RECORD: PresetEntryRecord = Object.freeze({});

function staticRecordFor(
	key: PresetModuleName | undefined,
	entry: PresetEntry | undefined
): PresetEntryRecord | undefined {
	return entry === undefined
		? NO_RECORD
		: key === undefined
			? undefined
			: typeof entry !== 'function'
				? toRecord(entry)
				: simpleRecord(entry);
}

/** What the init-time key scan answers, whichever iteration strategy produced it. */
type InitFlags = {
	oninit: boolean;
	motionKey: boolean;
	variantsProp: boolean;
	livePreset: boolean;
	defaultsProp: boolean;
	presetLayer: boolean;
};

/** The one classification both platform scans share: which init fact, if any, `key` answers. */
function classifyInitKey(flags: InitFlags, key: string | symbol): void {
	if (key === 'oninit') flags.oninit = true;
	else if (
		key === 'motion' ||
		key === 'initial' ||
		key === 'enter' ||
		key === 'exit' ||
		key === 'animate'
	)
		flags.motionKey = true;
	else if (key === 'variants') flags.variantsProp = true;
	else if (key === 'preset') flags.livePreset = true;
	else if (key === 'defaults') flags.defaultsProp = true;
	else if (key === 'presetLayer') flags.presetLayer = true;
}

function noFlags(): InitFlags {
	return {
		oninit: false,
		motionKey: false,
		variantsProp: false,
		livePreset: false,
		defaultsProp: false,
		presetLayer: false
	};
}

/** Server: `props()` is a plain object (`rest_props` in `svelte/internal/server`), so a `for…in`
 * needs no proxy `ownKeys` trap — cheaper than `Reflect.ownKeys` for the same answer. */
function scanInitKeysPlain(obj: Record<string, unknown>): InitFlags {
	const flags = noFlags();
	for (const key in obj) classifyInitKey(flags, key);
	return flags;
}

/** Client: `props()` is a proxy, so ONE `Reflect.ownKeys` (strings and symbols in one pass, same
 * order) beats a `for…in` plus `Object.getOwnPropertySymbols`. */
function scanInitKeysProxy(obj: Record<string | symbol, unknown>): InitFlags {
	const flags = noFlags();
	for (const key of Reflect.ownKeys(obj)) classifyInitKey(flags, key);
	return flags;
}

/**
 * A resolved layer that adds nothing `#resolve()` applies — no class, no attrs. Its motion was
 * folded at init (`motionLayersOf`), so it does not decide the lane.
 */
function isInertLayer(layer: PresetEntryRecord | undefined): boolean {
	if (layer === undefined) return true;
	const klass = layer.class as unknown;
	if (klass && !(Array.isArray(klass) && klass.length === 0)) return false;
	const attrs = layer.attrs as Record<string, unknown> | undefined;
	if (attrs) for (const _ in attrs) return false;
	return true;
}

/** Whether any motion layer yields something (`null` counts: it disables a phase). No closure. */
function yieldsMotion(layers: readonly unknown[]): boolean {
	for (let i = 0; i < layers.length; i++) if (layers[i] !== undefined) return true;
	return false;
}

/** What a part's motion layers are read from — everything `element()` knows at init. */
type MotionSources = {
	spec: ElementSpec;
	props: () => Record<string, unknown>;
	presetLayer: boolean;
	defaultsProp: boolean;
	state: unknown;
	presetMotion: unknown;
	consumerMotion: (() => unknown) | undefined;
};

/**
 * Motion, lowest first, merged per phase: the preset, the instance layer, the part's own, then the
 * consumer's (`null` disables). Defaults — the consumer's `defaults`, then the part's built-in — are
 * a FALLBACK, used only when none of those supplies motion. "Declared" is what the layers YIELD at
 * init, not whether a thunk exists: a part that always passes a layer, or `defaults` holding only
 * attributes, must not take the motion render path.
 */
function motionLayersOf(m: MotionSources): (Motion<never> | null | undefined)[] {
	const partLayer = m.spec.layer?.();
	const extraLayer = consumerLayerOf(partLayer, m.presetLayer ? m.props() : undefined);
	const layers = [
		m.presetMotion as Motion<never> | undefined,
		partLayer
			? (resolvePresetLayer(partLayer, m.state as never)?.motion as Motion<never> | undefined)
			: undefined,
		extraLayer
			? (resolvePresetLayer(extraLayer, m.state as never)?.motion as Motion<never> | undefined)
			: undefined,
		m.spec.motion?.(),
		m.consumerMotion?.() as Motion<never> | null | undefined
	];
	if (yieldsMotion(layers)) return layers;
	return [m.spec.defaultMotion?.(), defaultsMotion(m)];
}

function defaultsMotion(m: MotionSources): Motion<never> | null | undefined {
	return m.defaultsProp
		? (extractMotion(m.props().defaults as Record<string, unknown> | undefined) as
				| Motion<never>
				| null
				| undefined)
		: undefined;
}

/** `yieldsMotion(motionLayersOf(m))` without building either array — the same reads, short-circuited. */
function initYieldsMotion(m: MotionSources): boolean {
	if (m.presetMotion !== undefined) return true;
	const partLayer = m.spec.layer?.();
	if (partLayer && resolvePresetLayer(partLayer, m.state as never)?.motion !== undefined)
		return true;
	const extraLayer = consumerLayerOf(partLayer, m.presetLayer ? m.props() : undefined);
	if (extraLayer && resolvePresetLayer(extraLayer, m.state as never)?.motion !== undefined)
		return true;
	if (m.spec.motion?.() !== undefined) return true;
	if (m.consumerMotion?.() !== undefined) return true;
	return m.spec.defaultMotion?.() !== undefined || defaultsMotion(m) !== undefined;
}

/** 0 = no own attrs, 1 = constant object, 2 = thunk (reads Bond state). */
type OwnAttrsKind = 0 | 1 | 2;

export function element(props: () => Record<string, unknown>, spec: ElementSpec): KernelElement {
	// Preset installation is initialization-scoped: read once, like every caller before this one.
	const installed: Partial<Preset> | undefined = getPreset();

	// Array form, hoisted and now shared module-wide per `spec.class`: `mergeClassesWithPreset`
	// memoises only a flat string array keyed on its first element.
	const userBase = getUserBase(spec.class);

	// The part's own attrs — a THUNK reads Bond state, not consumer props, so on the client it gets
	// its own $derived, held on the Handle; a plain object needs no wrapping at all (point 4).
	let ownAttrsKind: OwnAttrsKind = 0;
	let ownAttrsValue: Record<string, unknown> | (() => Record<string, unknown>) | undefined;
	if (typeof spec.attrs === 'function') {
		ownAttrsKind = 2;
		ownAttrsValue = spec.attrs;
	} else if (spec.attrs) {
		ownAttrsKind = 1;
		ownAttrsValue = spec.attrs;
	}

	// ONE key scan at init: answers whether `oninit`, any motion key, a consumer `variants` or a
	// live `preset` prop were ever passed. Untracked only on the client, where `props()` is a proxy
	// and the untrack call earns its closure; on the server `untrack` is trivial but its closure is
	// not, so the plain-object scan runs directly.
	const flags = BROWSER ? untrack(() => scanInitKeysProxy(props())) : scanInitKeysPlain(props());

	// A preset's `render` is structural — which tag, which renderer — and is read once, at init, the
	// way the lane always was. It reaches the DOM only through `Kernel.render`: a part that spreads
	// `el.attrs` on a literal tag cannot honour it, and DEV says so once per key.
	// Same key `#resolve()` uses: the consumer's `preset` prop, otherwise the part's own.
	const livePresetKey = flags.livePreset ? untrack(() => props().preset) : undefined;
	const initialEntry = entryFor(
		installed,
		(typeof livePresetKey === 'string' ? livePresetKey : spec.preset) as
			| PresetModuleName
			| undefined
	);
	const staticRecordValue = staticRecordFor(spec.preset, initialEntry);
	const prepared =
		!staticRecordValue && typeof initialEntry === 'function'
			? preparePresetEntry(initialEntry)
			: undefined;
	// L4: whether anything will actually read `state` this init. A context HANDLE in `spec.state`
	// only pays its `getContext` when one of these is true; a plain value (most Bonds still passed
	// directly) is unaffected either way.
	// `typeof initialEntry === 'function'` is true for every shipped `defaultPreset` entry too (the
	// `entry(...)` factory always returns a function) — but `simpleRecord` already resolved those
	// WITHOUT reading state (their registered record, `preset/simple-entry.ts`). Only a genuine
	// function entry that `simpleRecord` could NOT statically resolve — `staticRecordValue ===
	// undefined` — is actually about to be called with `{ bond: state }` below, so only THAT case needs the Bond.
	const needsState =
		(staticRecordValue === undefined && typeof initialEntry === 'function') ||
		!!spec.layer ||
		!!spec.variantProps ||
		!!staticRecordValue?.variants ||
		!!staticRecordValue?.compounds ||
		flags.variantsProp ||
		flags.livePreset ||
		flags.presetLayer ||
		flags.oninit;
	const state = resolveState(spec, needsState);
	const initialRecord =
		staticRecordValue ??
		(typeof initialEntry === 'function'
			? prepared
				? prepared.resolve({ bond: state } as never)
				: toRecord(initialEntry({ bond: state } as never))
			: undefined);
	// L1: a static preset entry — resolved once above, from a non-function entry or a cached
	// `simpleRecord` hit, never a fresh call — with no variants/compounds of its OWN. Dormant
	// `variantProps` do not disqualify it: nothing consumes them without a variant definition, and
	// consumer-local variants and preset rerouting still fall through inside `#resolve()`.
	// A declared `layer` does not disqualify it: most layers are an optional family slot
	// (`bond.props.presets?.body`) that is unset, so `#resolve()` reads the thunk (tracked) and stays
	// on the static lane while it yields `undefined`. A consumer-local `variants` prop still routes
	// through the generic branch inside `#resolve()`, checked there since it can change reactively.
	// `#resolve()` reuses `staticRecordValue` instead of probing the registry a second time.
	const staticEntry =
		staticRecordValue !== undefined && !staticRecordValue.variants && !staticRecordValue.compounds;
	// Precomputed once PER (record, base class) PAIR, shared module-wide (L6): the exact attrs
	// object a static part resolves to when the consumer passes no class, no `defaults` and the part
	// has no own attrs — `#resolve()` hands this back BY REFERENCE, so the common part (a card
	// header, a badge) allocates nothing per resolution, and every instance of that part shares one.
	const staticBase: Record<string | symbol, unknown> | undefined = staticEntry
		? getStaticBase(staticRecordValue!, spec.class, userBase, spec.border !== false)
		: undefined;
	const presetRender = initialRecord?.render;
	if (DEV && presetRender && spec.as === undefined && spec.base === undefined) {
		warnLiteralRender(spec.preset!);
	}

	// `oninit`: the string-keyed hook that survives server `rest_props`, so it fires synchronously
	// pre-mount on the server AND again on client hydration — keep it idempotent. Read untracked and
	// run here, during init, which is where the part is built; the returned cleanup runs on client
	// teardown only. Symbol-keyed lifecycle keys are gone with the old runtime.
	const oninit = flags.oninit
		? (untrack(() => props().oninit) as ((state?: unknown) => void | (() => void)) | undefined)
		: undefined;
	if (oninit) {
		const cleanup = oninit(state);
		if (BROWSER && typeof cleanup === 'function') $effect(() => cleanup);
	}

	// Motion a CONSUMER passed, for a part that declares none of its own: `motion`, or the four
	// phase props spelled separately. Allocated only when the ownKeys pass above actually saw one of
	// those keys — most parts never do. Read raw and untracked at init — reading a resolved
	// presentation here would make every part resolve eagerly (`resolve-count` cannot see that,
	// because an init-time read of a `$derived` neither counts nor subscribes).
	const consumerMotion = flags.motionKey
		? (): unknown => {
				const p = props();
				if (p.motion) return p.motion;
				if (p.initial || p.enter || p.exit || p.animate) {
					return { initial: p.initial, enter: p.enter, exit: p.exit, animate: p.animate };
				}
				return undefined;
			}
		: undefined;
	// A preset may declare the motion itself (`record.motion`), and a part that names no motion of
	// its own still owes it — that is how a themed button animates without every call site saying so.
	// Structural, like `render`: read from the init record, not re-read per resolve.
	const presetMotion = initialRecord?.motion;
	// Motion, lowest first, merged per phase: the preset, the instance layer, the part's own, then
	// the consumer's (`null` disables). Defaults — the consumer's `defaults`, then the part's built-in
	// — are a FALLBACK, used only when none of those supplies motion.
	// "Declared" is what the layers YIELD at init, not whether a thunk exists: a part that always
	// passes a layer, or `defaults` holding only attributes, must not take the motion render path.
	// The init probe allocates nothing for a part with no motion source, and no layer arrays for one
	// that has a source but yields nothing at init (most parts declaring a `layer` or `motion` thunk).
	let specMotion: ElementSpec['motion'];
	if (
		spec.defaultMotion ||
		flags.defaultsProp ||
		presetMotion ||
		spec.layer ||
		flags.presetLayer ||
		spec.motion ||
		consumerMotion
	) {
		const sources: MotionSources = {
			spec,
			props,
			presetLayer: flags.presetLayer,
			defaultsProp: flags.defaultsProp,
			state,
			presetMotion,
			consumerMotion
		};
		if (BROWSER ? untrack(() => initYieldsMotion(sources)) : initYieldsMotion(sources))
			specMotion = () => resolveMotionLayers<never>(motionLayersOf(sources));
	}

	let motionOptions: ElementMotionOptions<never> | undefined;
	if (specMotion) {
		motionOptions = {
			motion: () => (specMotion() ?? undefined) as never,
			onmount: () => props().onmount as never,
			ondestroy: () => props().ondestroy as never,
			onintroend: () => props().onintroend as never,
			onexitend: () => props().onexitend as never,
			once: true
		};
	}

	// One allocation per part: a positional handoff, not an options object. Moving this body into the
	// constructor reads better but measured 5-10% slower on SSR (card, menu; 2026-11-01).
	return new Handle(
		props,
		spec,
		specMotion,
		installed,
		state,
		staticRecordValue,
		staticEntry,
		staticBase,
		userBase,
		ownAttrsKind,
		ownAttrsValue,
		motionOptions,
		presetRender,
		prepared
	);
}

/** @internal */
export class Handle implements KernelElement {
	readonly #props: () => Record<string, unknown>;
	readonly #spec: ElementSpec;
	/** The motion this part resolves, decided at init; `undefined` = it never animates. */
	readonly #specMotion: ElementSpec['motion'];
	readonly #installed: Partial<Preset> | undefined;
	readonly #prepared: PreparedPresetEntry | undefined;
	readonly #state: unknown;
	readonly #staticRecordValue: PresetEntryRecord | undefined;
	readonly #staticEntry: boolean;
	readonly #staticBase: Record<string | symbol, unknown> | undefined;
	readonly #userBase: readonly string[];

	readonly #ownAttrsKind: OwnAttrsKind;
	readonly #ownAttrsConstant: Record<string, unknown> | undefined;
	readonly #ownAttrsThunk: (() => Record<string, unknown>) | undefined;
	readonly #ownAttrsMemo: (() => Record<string, unknown>) | undefined;
	#ownMergedCache: Map<string, string> | undefined;
	// The generic lane's last `[spec.class, ownClass, '$preset']`, reused while the own class holds
	// (a broad update rewrites the consumer class, not the part's state class). One slot, not a Map:
	// a server Handle resolves once, so a Map would be pure allocation there.
	#userOwn: string | undefined;
	#userWithOwn: readonly string[] | undefined;

	#motion: ElementMotion<never> | ElementMotionOptions<never> | undefined;
	readonly #tag: string;
	/** The preset's `render.as`, when it declared one — the fallback for a part's own `as`. */
	readonly #fallbackTag: string;
	readonly #presetBase: unknown;
	#mode: RenderMode | undefined;

	readonly #attrsFn: () => Record<string | symbol, unknown>;
	#once: Record<string | symbol, unknown> | undefined;

	constructor(
		props: () => Record<string, unknown>,
		spec: ElementSpec,
		specMotion: ElementSpec['motion'],
		installed: Partial<Preset> | undefined,
		state: unknown,
		staticRecordValue: PresetEntryRecord | undefined,
		staticEntry: boolean,
		staticBase: Record<string | symbol, unknown> | undefined,
		userBase: readonly string[],
		ownAttrsKind: OwnAttrsKind,
		ownAttrsValue: Record<string, unknown> | (() => Record<string, unknown>) | undefined,
		motion: ElementMotionOptions<never> | undefined,
		presetRender: PresetRender | undefined,
		prepared: PreparedPresetEntry | undefined
	) {
		this.#props = props;
		this.#spec = spec;
		this.#specMotion = specMotion;
		this.#installed = installed;
		this.#prepared = prepared;
		this.#state = state;
		this.#staticRecordValue = staticRecordValue;
		this.#staticEntry = staticEntry;
		this.#staticBase = staticBase;
		this.#userBase = userBase;

		this.#ownAttrsKind = ownAttrsKind;
		if (ownAttrsKind === 1) {
			this.#ownAttrsConstant = ownAttrsValue as Record<string, unknown>;
		} else if (ownAttrsKind === 2) {
			const thunk = ownAttrsValue as () => Record<string, unknown>;
			// A consumer-prop change (the broad `class` update) re-reads this cached object instead of
			// re-running the Bond reads — the thunk was 5.4% (card) / 8.1% (table) of the broad-update
			// profile. On the server the thunk runs once per render anyway, so it needs no memo.
			if (BROWSER) {
				const memo = $derived.by(thunk);
				this.#ownAttrsMemo = () => memo;
			} else {
				this.#ownAttrsThunk = thunk;
			}
		}

		this.#motion = motion;
		this.#fallbackTag = presetRender?.as ?? (typeof spec.as === 'string' ? spec.as : 'div');
		// The tag is decided ONCE, at init — the same rule the lane always had. A consumer's `as`
		// (read here, at init) wins over the preset's `render.as`, which wins over the part's own; the
		// result is a fixed string, so `div`/`h3`/`button` take their literal leaf and anything else
		// the dynamic one. An `as` that changes after init is not honoured; nothing in the repo does.
		this.#tag =
			typeof spec.as === 'function' ? (spec.as() ?? this.#fallbackTag) : this.#fallbackTag;
		this.#presetBase = presetRender?.base;

		// ONE memo, deliberately (unchanged from the prior lane). On the server the resolution runs
		// once and is cached lazily — most parts never read `.attrs` more than once per render, and a
		// part that does (attrs + attributes + class) shares the one computation.
		if (BROWSER) {
			const memo = $derived.by(() => this.#resolve());
			this.#attrsFn = () => memo;
		} else {
			// A method reference, not a closure: one fewer allocation per part per server render.
			this.#attrsFn = this.#serverAttrs;
		}
	}

	#serverAttrs(): Record<string | symbol, unknown> {
		return (this.#once ??= this.#resolve());
	}

	#ownAttrs(): Record<string, unknown> | undefined {
		if (this.#ownAttrsKind === 0) return undefined;
		if (this.#ownAttrsKind === 1) return this.#ownAttrsConstant;
		return this.#ownAttrsMemo ? this.#ownAttrsMemo() : this.#ownAttrsThunk!();
	}

	// An own state class merged onto the static base, cached per distinct value on this instance.
	// A part cycles through a handful of these (selected / not, disabled / not); the cap keeps a
	// pathological computed class from growing the map.
	#ownMerged(ownClass: string): string {
		let hit = this.#ownMergedCache?.get(ownClass);
		if (hit !== undefined) return hit;
		hit = mergeClassesWithPreset(
			[this.#spec.class, ownClass, '$preset'],
			this.#staticRecordValue!.class,
			undefined,
			this.#spec.border !== false
		);
		if ((this.#ownMergedCache ??= new Map()).size < 8) this.#ownMergedCache.set(ownClass, hit);
		return hit;
	}

	#userFor(ownClass: string): readonly string[] {
		if (ownClass !== this.#userOwn || this.#userWithOwn === undefined) {
			this.#userOwn = ownClass;
			this.#userWithOwn = [this.#spec.class, ownClass, '$preset'];
		}
		return this.#userWithOwn;
	}

	// Splitting the expensive half (preset, variants, `tailwind-merge`) from the cheap merge was
	// tried on 2026-08-27 to stop an unrelated attribute change from re-resolving classes — and
	// MEASURED WORSE: card broad update 8.3 → 9.2 µs, card-direct 4.9 → 8.5, mount +1.5 on both. A
	// broad update changes `class`, so the expensive half re-runs anyway, and the split adds a second
	// signal and a wrapper object per part. See §18 of perf-vs-shadcn-2026-08.md.
	#resolve(): Record<string | symbol, unknown> {
		const spec = this.#spec;
		const state = this.#state;
		const consumer = this.#props();
		const key = (typeof consumer.preset === 'string' ? consumer.preset : spec.preset) as
			| PresetModuleName
			| undefined;
		// The static fast path only applies while the consumer hasn't rerouted the preset key —
		// `staticEntry` was classified against `spec.preset`, so a live `preset` prop (rare; only a
		// generic seam probe exercises it) falls straight through to the generic branch below.
		// A declared layer is read here, inside the memo, so a slot set later re-routes the part: it
		// stays on the static lane only while the layer yields nothing it would apply — `undefined`,
		// or an empty record (a preset's unstyled `card.body` slot).
		const partLayer = spec.layer?.();
		const layer =
			partLayer === undefined ? undefined : resolvePresetLayer(partLayer, state as never);
		// Motion existence is fixed at init (`specMotion` in `element()`): a slot that starts yielding
		// motion later cannot change the leaf `Kernel.render` already chose, so it is dropped. Say so.
		if (DEV && this.#specMotion === undefined && layer?.motion != null && hasMotion(layer.motion))
			warnLateMotion(spec.preset ?? this.#tag);
		const useStatic = this.#staticEntry && key === spec.preset && isInertLayer(layer);
		let record: PresetEntryRecord | undefined;
		if (useStatic) {
			record = this.#staticRecordValue;
		} else {
			const entry = entryFor(this.#installed, key);
			// Class-only default entries resolve once per entry; a function entry that may read state
			// resolves inside the memo so its reads are tracked.
			record =
				staticRecordFor(key, entry) ??
				(typeof entry === 'function'
					? this.#prepared?.entry === entry
						? this.#prepared.resolve({ bond: state } as never)
						: toRecord(entry({ bond: state } as never))
					: undefined);
		}
		const own = this.#ownAttrs();
		// The static lane (L1/L2): a static entry with no consumer `variants`/`defaults`. Everything a
		// part can still vary here — its own attrs, an own state class, the consumer's class — is
		// layered onto `staticBase` without touching the variant/layer machinery below:
		//   - nothing varies → `staticBase` BY REFERENCE (zero allocation);
		//   - an own state class → merged once per distinct value per instance (`#ownMerged`), so a
		//     row toggling `selected` never re-runs tailwind-merge;
		//   - a consumer class → one `withConsumerClass` on top (shadcn's own `cn()` cost).
		// A consumer class carrying its own `$preset` sentinel, or a non-string own class, still
		// needs the array merge and falls through. Key order matches the generic build exactly:
		// `class`, preset attrs, then the part's own keys minus `class`.
		if (
			useStatic &&
			consumer.variants === undefined &&
			consumer.defaults === undefined &&
			consumer.presetLayer === undefined
		) {
			const consumerClass = consumer.class as ClassValue | undefined;
			const ownClass = own !== undefined ? own.class : undefined;
			if (
				(ownClass === undefined || typeof ownClass === 'string') &&
				(consumerClass === undefined || !containsPlaceholder(consumerClass))
			) {
				const stable = ownClass ? this.#ownMerged(ownClass) : (this.#staticBase!.class as string);
				const klass =
					consumerClass === undefined ? stable : withConsumerClass(stable, consumerClass);
				let base: Record<string | symbol, unknown>;
				if (own === undefined) {
					base =
						klass === this.#staticBase!.class
							? this.#staticBase!
							: { ...this.#staticBase, class: klass };
				} else {
					base = { ...this.#staticBase, class: klass };
					for (const k in own) if (k !== 'class') base[k] = own[k];
					// `for…in` skips symbols, and own attrs may carry a symbol-keyed attachment (an
					// `animate` driver riding the spread). Attachments never render on the server, and a
					// second object spread here measured +10-24% SSR on attr-heavy parts, so only the
					// client copies them.
					if (BROWSER)
						for (const k of Object.getOwnPropertySymbols(own))
							base[k] = (own as Record<symbol, unknown>)[k];
				}
				// `staticBase` is shared by every instance of the part, so it is merged into a copy; a base
				// built just above is this resolve's own and takes the consumer's props in place.
				return base === this.#staticBase
					? mergeSpreadProps(base, consumerAttrs(consumer, undefined), USER_LAYER)
					: mergeSpreadPropsInto(base, consumerAttrs(consumer, undefined), USER_LAYER);
			}
		}
		// Variants: the preset's, a consumer-local definition, or both — selected by `variantProps`
		// and the consumer's own props, whose selector keys then stay off the DOM.
		// A tagged local definition's function config runs once here, shared by the resolve and the
		// consumed-key scan below.
		const localDef = consumer.variants ? unwrapVariantDef(consumer.variants, state) : undefined;
		const local = localDef ? resolveLocalVariants(localDef, state as never, consumer) : undefined;
		// `variantProps` is a lookup layer ahead of the consumer's props — never spread together with
		// the rest-props proxy inside this derived.
		const variant =
			record?.variants || record?.compounds || local
				? mergeVariants(
						record?.variants,
						record?.class,
						record?.compounds,
						record?.defaults,
						local,
						// No Bond for preset variant functions: a Bond-free resolve is what lets the
						// variant memo (`resolveVariants`) hit. Bond-reading variants belong in the part.
						null,
						consumer,
						spec.variantProps?.()
					)
				: undefined;
		const consumed = resolveConsumedVariantKeys(record, localDef as never, undefined);
		// The part's family layer (resolved above), then the consumer's `presetLayer` on top (consumer wins).
		const extraLayer = consumerLayerOf(partLayer, consumer);
		const consumerLayer = extraLayer ? resolvePresetLayer(extraLayer, state as never) : undefined;
		if (
			DEV &&
			this.#specMotion === undefined &&
			consumerLayer?.motion != null &&
			hasMotion(consumerLayer.motion)
		)
			warnLateMotion(spec.preset ?? this.#tag);
		// A part's own `class` (state classes: disabled, selected) sits after its base and before the
		// preset and the consumer's class, which is where `beforePreset` used to put it. Strings only:
		// the class memo caches flat string arrays. The key leaves the attribute object either way,
		// so an `undefined` own class can never blank the resolved one.
		// Read here, restored after `own` is assigned below: no rest object per resolve.
		const ownHasClass = own !== undefined && 'class' in own;
		const ownClass = ownHasClass ? (own!.class as string | undefined) : undefined;
		const consumerClass = consumer.class as ClassValue | undefined;
		const user = ownClass ? this.#userFor(ownClass) : this.#userBase;
		// Same shape as before a consumer layer existed when there is none, so the class memo sees
		// exactly what it always has. With neither a layer class nor a consumer-layer class no array
		// is built at all: the variant's class passes through as-is.
		const layerVariantClass = consumerLayer?.class
			? [variant?.class as ClassValue, layer?.class, consumerLayer.class]
			: layer?.class
				? [variant?.class as ClassValue, layer.class]
				: (variant?.class as ClassValue | undefined);
		const presetClassForMerge = variant ? undefined : record?.class;
		// L2: the consumer's class is deliberately NOT in `user` -- the array the class memo keys and
		// compares on. A broad update rewrites `consumerClass` every tick, and folding it in here made
		// every entry a fresh shape the memo could never hit again. `user` stays the stable axis (base,
		// own state class, preset placeholder); `withConsumerClass` layers the consumer's class on top
		// afterward, uncached, at the same one-`cn()` cost shadcn's own call site pays.
		//
		// The one exception: a consumer class that itself carries a `$preset` sentinel -- a part
		// forwarding its OWN class-with-placeholder as another part's consumer class
		// (select-trigger.svelte handing [..., '$preset', klass] to DropdownMenu's Trigger). That
		// placeholder must be substituted by THIS merge, so it stays inside the array and takes the
		// one-call path exactly as before L2 -- never cached, since a class carrying its own sentinel
		// is never shape-stable across calls anyway.
		const klass = containsPlaceholder(consumerClass)
			? mergeClassesWithPreset(
					ownClass
						? [spec.class, ownClass, '$preset', consumerClass]
						: [spec.class, '$preset', consumerClass],
					presetClassForMerge,
					layerVariantClass,
					spec.border !== false
				)
			: withConsumerClass(
					mergeClassesWithPreset(
						user,
						presetClassForMerge,
						layerVariantClass,
						spec.border !== false
					),
					consumerClass
				);
		const presetAttrs = record?.attrs as Record<string, unknown> | undefined;
		const variantAttrs = variant
			? variantAttributes(variant as Record<string, unknown>)
			: undefined;
		const layerAttrs = layer?.attrs as Record<string, unknown> | undefined;
		const consumerLayerAttrs = consumerLayer?.attrs as Record<string, unknown> | undefined;
		// `class` first, then the preset's, the variant's, the layer's and the part's own attributes,
		// then the consumer's: one object, in the order the element renders them. `defaults` are
		// author-supplied attributes with the LOWEST precedence: the preset, the variant, the layer,
		// the part's own attrs and the consumer's props all beat them — that is what makes
		// `type="button"` a default a consumer can replace rather than an override.
		//
		// Built key by key rather than five unconditional spreads: `{...undefined}` is a no-op but
		// still an object-shape transition V8 has to walk, and every layer here is `undefined` on the
		// common part. Order matches the spread it replaces exactly.
		const defaults = consumer.defaults as Record<string, unknown> | undefined;
		const base: Record<string | symbol, unknown> = { class: klass };
		if (defaults) Object.assign(base, defaults);
		if (presetAttrs) Object.assign(base, presetAttrs);
		if (variantAttrs) Object.assign(base, variantAttrs);
		if (layerAttrs) Object.assign(base, layerAttrs);
		if (consumerLayerAttrs) Object.assign(base, consumerLayerAttrs);
		if (own) {
			const kept = base.class;
			Object.assign(base, own);
			if (ownHasClass) base.class = kept;
		}
		return mergeSpreadPropsInto(base, consumerAttrs(consumer, consumed), USER_LAYER);
	}

	#base(): unknown {
		return this.#spec.base?.() ?? this.#presetBase;
	}
	get attrs(): LeafAttrs {
		return this.#attrsFn() as LeafAttrs;
	}
	tag() {
		return this.#tag as string;
	}
	spread() {
		return this.#attrsFn();
	}
	class() {
		return this.#attrsFn().class as string;
	}
	attributes() {
		const { class: _klass, ...rest } = this.#attrsFn();
		return rest;
	}
	motion() {
		if (this.#motion && !('attach' in this.#motion)) {
			this.#motion = useElementMotion(this.#motion);
		}
		return this.#motion;
	}
	resolvedMotion() {
		return this.#specMotion?.() ?? NO_MOTION;
	}
	// Decided once: a part's reason to escalate is declared in its spec, not discovered.
	mode() {
		const fixed = this.#tag as string;
		if (this.#mode === undefined) {
			const resolvedMotion = this.resolvedMotion();
			// A never-unmounted element reaches a transition leaf and then never fires its `exit`, which
			// reads as "the close animation is broken". Say so instead.
			if (DEV && this.#spec.persistent && hasResolvedTransition(resolvedMotion))
				warnUnreachableTransition(this.#spec.preset ?? fixed);
			this.#mode = renderMode({
				isDiv: fixed === 'div',
				isHeading: fixed === 'h3',
				isButton: fixed === 'button',
				motion: resolvedMotion,
				attrs: this.#attrsFn(),
				base: this.#base()
			});
			// Kernel.render chooses its leaf during component init. Only native transition leaves
			// need this owner; HtmlElement and custom renderers construct their own, from raw motion.
			if (
				this.#mode === 'divLocal' ||
				this.#mode === 'dynamicLocal' ||
				this.#mode === 'divGlobal' ||
				this.#mode === 'dynamicGlobal'
			)
				this.motion();
		}
		return this.#mode;
	}
	// Internal dispatch metadata, deliberately not added to the structural KernelElement contract.
	// Unlike renderer(), this reads no attributes or Bond state through presentation resolution.
	renderTarget(): RenderTarget {
		return resolveRenderTarget(this.#base(), fallbackRenderer);
	}
	renderer() {
		const target = this.renderTarget();
		const { class: klass, ...rest } = this.#attrsFn();
		const rendererProps = resolveRendererProps(
			target,
			klass as string,
			this.tag(),
			rest,
			this.#specMotion?.() ?? NO_MOTION,
			{ presentationResolved: target.kind === 'component' && target.component === fallbackRenderer }
		);
		return { component: resolveRendererComponent(target, SnippetAdapter), props: rendererProps };
	}
}

function hasResolvedTransition(motion: object): boolean {
	const phases = motion as { enter?: unknown; exit?: unknown };
	return phases.enter != null || phases.exit != null;
}

const warnedUnreachableTransition = new Set<string>();
function warnUnreachableTransition(key: string): void {
	if (warnedUnreachableTransition.has(key)) return;
	warnedUnreachableTransition.add(key);
	console.warn(
		`[ixirjs] "${key}" resolves an \`enter\`/\`exit\` transition, but this element stays mounted — Svelte runs an out-transition only when a node is removed, so \`exit\` never plays. Express the motion as an \`animate\` driver that reads the open state, the way the built-in overlay motion does.`
	);
}

const warnedLateMotion = new Set<string>();
function warnLateMotion(key: string): void {
	if (warnedLateMotion.has(key)) return;
	warnedLateMotion.add(key);
	console.warn(
		`[ixirjs] "${key}" received layer motion after init. Whether a part animates is decided once, when it is created, so this motion is ignored. Supply it from the first render.`
	);
}

const warnedLiteralRender = new Set<string>();
function warnLiteralRender(key: string): void {
	if (warnedLiteralRender.has(key)) return;
	warnedLiteralRender.add(key);
	console.warn(
		`[ixirjs] preset "${key}" declares \`render\`, but the part renders a literal element and ignores it. A part honours \`render.as\`/\`render.base\` only when it dispatches through Kernel.render (declare \`as\` or \`base\` in its spec).`
	);
}
