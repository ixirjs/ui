import type { BondLike as Bond } from '$ixirjs/ui/kernel/types';

// Lifecycle key prefix is retained for diagnostics only. Lifecycle identity is held in a
// global metadata registry; a symbol description is forgeable and must not define behavior.
const LIFECYCLE_PREFIX = '@ixirjs/lifecycle';

// Phase a symbol-keyed lifecycle callback fires at: `mount` (in DOM) or `destroy` (teardown).
// Both are client-only — Svelte's server rest_props drops symbol props during SSR. Init-time
// logic uses Kernel's string-keyed `oninit` prop, which survives server rest_props and fires
// synchronously before mount on both server and client (see runLifecycle).
export type LifecycleType = 'mount' | 'destroy';

// A lifecycle callback: receives the atom's bond; `init`/`mount` may return a cleanup.
export type LifecycleAttachment<B extends Bond = Bond> = (bond?: B) => void | (() => void);

function buildKey(type: LifecycleType) {
	return [LIFECYCLE_PREFIX, type].join('/');
}

// Phantom brands carrying phase and bond type into the type system (no runtime value).
declare const phaseBrand: unique symbol;
declare const bondBrand: unique symbol;

// A lifecycle key with phase T and bond B in the type system; a symbol at runtime.
export type LifecycleKey<T extends LifecycleType = 'mount', B extends Bond = Bond> = symbol & {
	readonly [phaseBrand]: T;
	readonly [bondBrand]: B;
};

// Global metadata survives HMR and duplicate package copies while preserving each key's
// unforgeable identity. Symbol descriptions remain useful in diagnostics, never classification.
const LIFECYCLE_META = Symbol.for('@ixirjs/lifecycle/meta');
const MINTED_COUNT = Symbol.for('@ixirjs/lifecycle/minted-count');
// TypeScript's bundled WeakMap declaration has not yet caught up with runtimes that accept
// non-registered symbols as weak keys. Keep that compatibility boundary local and explicit.
type SymbolLifecycleMetadata = {
	get(key: symbol): LifecycleType | undefined;
	set(key: symbol, type: LifecycleType): void;
};
type LifecycleGlobal = {
	[LIFECYCLE_META]?: SymbolLifecycleMetadata;
	[MINTED_COUNT]?: number;
};
const GLOBAL = globalThis as LifecycleGlobal;

function lifecycleMeta(): SymbolLifecycleMetadata {
	return (GLOBAL[LIFECYCLE_META] ??= new WeakMap() as unknown as SymbolLifecycleMetadata);
}

export function createLifecycleKey<T extends LifecycleType = 'mount', B extends Bond = Bond>(
	type?: T
): LifecycleKey<T, B> {
	const lifecycleType = type ?? 'mount';
	const key = Symbol(buildKey(lifecycleType));
	lifecycleMeta().set(key, lifecycleType);
	bumpMintedCount();
	return key as LifecycleKey<T, B>;
}

// Minted-key count shares the same global lifetime as metadata, avoiding symbol scans until
// lifecycle support has actually been used.

function bumpMintedCount() {
	GLOBAL[MINTED_COUNT] = (GLOBAL[MINTED_COUNT] ?? 0) + 1;
}

function hasMintedKeys(): boolean {
	return (GLOBAL[MINTED_COUNT] ?? 0) > 0;
}

/**
 * The phase a lifecycle key fires at, or `undefined` if it wasn't minted by this protocol.
 *
 * @deprecated No in-library caller outside its own module; kept because it is in the published
 * declaration baseline (`docs/api/current-baseline.json`). Removal needs a separate reviewed decision.
 */
export function lifecycleType(key: symbol): LifecycleType | undefined {
	return lifecycleMeta().get(key);
}

// All lifecycle callbacks of a props object, grouped by phase.
export type LifecycleProps<B extends Bond = Bond> = Record<LifecycleType, LifecycleAttachment<B>[]>;

const EMPTY_CALLBACKS = Object.freeze([]) as unknown as LifecycleAttachment[];

// Shared result for the no-callbacks case (vast majority of atoms) — avoids allocations per mount.
const NO_LIFECYCLE: LifecycleProps = Object.freeze({
	mount: EMPTY_CALLBACKS,
	destroy: EMPTY_CALLBACKS
});

/**
 * Collect every lifecycle callback from a props object, grouped by phase. One scan over the
 * symbol keys; string keys and node-attachment symbols are ignored, non-function values skipped.
 *
 * @deprecated No in-library caller outside its own module; kept because it is in the published
 * declaration baseline (`docs/api/current-baseline.json`). Removal needs a separate reviewed decision.
 */
export function getLifecycleProps<B extends Bond = Bond>(
	props: Record<PropertyKey, unknown>
): LifecycleProps<B> {
	// No key minted yet → none can be in these props; skip even the symbol scan.
	if (!hasMintedKeys()) return NO_LIFECYCLE as LifecycleProps<B>;

	const symbols = Object.getOwnPropertySymbols(props);
	if (symbols.length === 0) return NO_LIFECYCLE as LifecycleProps<B>;

	const phases: LifecycleProps<B> = { mount: [], destroy: [] };
	let found = false;
	for (const key of symbols) {
		const type = lifecycleType(key);
		if (!type) continue;
		const fn = props[key];
		if (typeof fn !== 'function') continue;
		phases[type].push(fn as LifecycleAttachment<B>);
		found = true;
	}
	// Symbols present but none are lifecycle callbacks (e.g. node attachments).
	if (!found) return NO_LIFECYCLE as LifecycleProps<B>;
	return phases;
}
