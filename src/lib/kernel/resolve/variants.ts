import type { BondLike as Bond } from '$ixirjs/ui/kernel/types';
import { type ClassValue, type VariantDefinition, VARIANT_DEF_TAG } from '$ixirjs/ui/utils';
import type { Motion } from '$ixirjs/ui/preset';
import { PRESET_SKIP } from './constants';
import { extractMotion, mergeMotionConfig } from './motion';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyVariantDefinition = VariantDefinition<any>;

// Effective value for `key`: an override wins, then own props key (even undefined), else defaults —
// no spread. `overrides` is a part's `variantProps()`, looked up ahead of the consumer's props so the
// Kernel never copies the rest-props proxy into a merged object.
function effectivePropValue(
	props: Record<string, unknown>,
	defaults: Record<string, unknown> | undefined,
	key: string,
	overrides: Record<string, unknown> | undefined
): unknown {
	if (overrides !== undefined && Object.hasOwn(overrides, key)) return overrides[key];
	if (Object.hasOwn(props, key)) return props[key];
	if (defaults !== undefined && Object.hasOwn(defaults, key)) return defaults[key];
	return undefined;
}

// ------------------------------------------------------------- memoized variant commits
// A commit is a pure function of the definition's contents plus the effective selector values, so a
// Bondless, compound-free commit can be served from a cache — PROVIDED the cache never trusts its
// key alone. The class memo (`classes.ts`) is the precedent, one level up: entries keyed by a
// stable reference, then VERIFIED element-wise on every probe, and never storing anything that could
// hide a live read. This memo mirrors all three: keyed on the definition object (which
// `getOrBuildPresetDef` rebuilds exactly when its sibling fields change), re-running the commit's
// reads on every probe (values, then each selected slot by reference, then an object slot's own
// props in order — so an in-place mutation of a stable definition still misses), and refusing any
// slot that is not a string or a plain scalar object (a function or nested object could read
// reactive state). Besides skipping the commit's materialization, the frozen packet it serves BY
// REFERENCE lets `#resolve()`'s downstream class merge (`classes.ts`) see a reference-stable variant
// array and settle on the first pointer `===` — the two memos compound instead of both building per
// part.
type VariantMemoEntry = {
	keys: readonly string[];
	values: readonly unknown[];
	slots: readonly unknown[];
	propKeys: ReadonlyArray<readonly string[] | undefined>;
	propVals: ReadonlyArray<readonly unknown[] | undefined>;
	packet: ResolvedProps;
};

// Keyed on the definition object: `presetDefCache` hands one shared definition per shipped family,
// and a consumer's freshly-built definition simply never collides. Weak — entries die with the
// definition, so no key cap is needed; only the per-definition bucket is capped.
const variantMemo = new WeakMap<object, VariantMemoEntry[]>();
const VARIANT_BUCKET_LIMIT = 8;

const NO_KEYS: readonly string[] = Object.freeze([]);
/** A variant map's own keys, reused across resolves while its key set is unchanged. */
const variantKeysCache = new WeakMap<object, readonly string[]>();

/**
 * `Object.keys(variantMap)` without the per-resolve array: the cached keys are re-verified in order
 * by an allocation-free `for…in`, so a map edited in place still yields its current keys (the memo
 * below compares them and must see an added or removed axis).
 */
function variantKeysOf(map: object): readonly string[] {
	const cached = variantKeysCache.get(map);
	if (cached) {
		let index = 0;
		let same = true;
		for (const key in map) {
			if (!Object.hasOwn(map, key)) continue;
			if (key !== cached[index++]) {
				same = false;
				break;
			}
		}
		if (same && index === cached.length) return cached;
	}
	const keys = Object.keys(map);
	variantKeysCache.set(map, keys);
	return keys;
}

function scalarLike(value: unknown): boolean {
	return (
		value === null ||
		value === undefined ||
		typeof value === 'string' ||
		typeof value === 'number' ||
		typeof value === 'boolean'
	);
}

/** Storable: a string, or a plain object whose own props are scalars (a flat string `class` allowed). */
function storableVariantSlot(value: unknown): value is string | Record<string, unknown> {
	if (typeof value === 'string') return true;
	if (!value || typeof value !== 'object') return false;
	for (const key in value) {
		const entry = (value as Record<string, unknown>)[key];
		if (key === 'class') {
			if (entry === undefined) continue;
			if (Array.isArray(entry)) {
				for (const item of entry) if (item && typeof item !== 'string') return false;
				continue;
			}
			if (typeof entry !== 'string') return false;
			continue;
		}
		if (!scalarLike(entry)) return false;
	}
	return true;
}

/** Element-wise, allocation-free: an object slot's own props, in order, against a stored snapshot. */
function sameSlotContents(
	slot: unknown,
	keys: readonly string[],
	values: readonly unknown[]
): boolean {
	const obj = slot as Record<string, unknown>;
	let index = 0;
	for (const key in obj) {
		if (!Object.hasOwn(obj, key)) continue;
		if (index >= keys.length || key !== keys[index]) return false;
		const stored = values[index] as unknown;
		const current = obj[key];
		// A flat string `class` array is storable; verify it element-wise, not by reference, so an
		// in-place edit of a shared array misses (mirrors `sameClass` in `classes.ts`).
		if (Array.isArray(stored) && stored !== current) {
			if (!Array.isArray(current) || stored.length !== current.length) return false;
			for (let i = 0; i < stored.length; i++) if (stored[i] !== current[i]) return false;
		} else if (current !== stored) {
			return false;
		}
		index++;
	}
	return index === keys.length;
}

// Resolve on every tracked read (a probe re-runs the commit's reads and compares; it never trusts
// the key alone). Variant maps and callbacks may themselves read reactive state, so function-valued
// slots and everything under a live Bond is committed afresh every call.
export function resolveVariants(
	def: AnyVariantDefinition,
	bond: Bond | null | undefined,
	props: Record<string, unknown>,
	overrides?: Record<string, unknown>
): ResolvedProps {
	const { variants: variantMap, compounds, defaults, class: baseClass } = def;

	const effectiveDefaults = defaults as Record<string, unknown> | undefined;
	const variantKeys = variantMap ? variantKeysOf(variantMap) : NO_KEYS;

	// The memoized commit: Bondless, no compounds, and every slot it selects must be storable. Probe
	// before materializing — a hit allocates nothing here, and a miss falls through cheaply.
	if (variantMap && !compounds?.length && (bond === null || bond === undefined)) {
		const bucket = variantMemo.get(def);
		if (bucket) {
			for (const hit of bucket) {
				if (hit.keys.length !== variantKeys.length) continue;
				let matched = true;
				for (let i = 0; matched && i < variantKeys.length; i++) {
					// `variantKeys` comes from `Object.keys` above, so an index inside the bound is
					// never undefined — asserted once, reused for all three readers.
					const key = variantKeys[i] as string;
					if (
						hit.keys[i] !== key ||
						effectivePropValue(props, effectiveDefaults, key, overrides) !== hit.values[i]
					) {
						matched = false;
						break;
					}
					// eslint-disable-next-line @typescript-eslint/no-explicit-any
					const slot = (variantMap as any)[key]?.[hit.values[i] as string];
					if (slot !== hit.slots[i]) {
						matched = false;
						break;
					}
					const propKeys = hit.propKeys[i];
					const propVals = hit.propVals[i];
					if (propKeys && propVals && !sameSlotContents(slot, propKeys, propVals)) {
						matched = false;
						break;
					}
				}
				if (matched) return hit.packet;
			}
		}
	}

	const classes: ClassValue[] = [];
	const attributes: Record<string, unknown> = {};
	let motion: Motion | null | undefined;

	// A preset record's `class` is a frozen ARRAY of strings. Pushed as one element it nests, and
	// `mergeClassesWithPreset` never stores a nested array — so every variant-bearing part (button,
	// badge) re-ran clsx + tailwind-merge per instance per render, +225% on button SSR. Flattened,
	// the result is a flat string array the memo stores and compares element-wise. clsx flattens
	// identically, so the merged string does not change.
	if (baseClass) {
		if (Array.isArray(baseClass)) {
			for (const item of baseClass) classes.push(item);
		} else {
			classes.push(baseClass);
		}
	}

	if (variantMap) {
		for (const key of variantKeys) {
			const value = effectivePropValue(props, effectiveDefaults, key, overrides);
			if (value === undefined) continue;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			const variantValue = (variantMap as any)[key]?.[value as string];
			if (variantValue === undefined) continue;

			const resolved = typeof variantValue === 'function' ? variantValue(bond) : variantValue;

			if (typeof resolved === 'string') {
				classes.push(resolved);
			} else if (typeof resolved === 'object' && resolved !== null) {
				const src = resolved as Record<string | symbol, unknown>;
				if ('class' in resolved) classes.push(src.class as ClassValue);
				motion = mergeMotionConfig(motion, extractMotion(src));
				// Variant values may publish ordinary DOM attrs as well as classes.
				for (const attr in resolved) {
					if (!Object.hasOwn(resolved, attr) || PRESET_SKIP.has(attr)) continue;
					attributes[attr] = src[attr];
				}
			}
		}
	}

	if (compounds?.length) {
		for (const compound of compounds) {
			const compoundClass = compound.class;
			let matches = true;
			for (const key in compound) {
				if (key === 'class' || !Object.hasOwn(compound, key)) continue;
				if (effectivePropValue(props, effectiveDefaults, key, overrides) !== compound[key]) {
					matches = false;
					break;
				}
			}
			if (!matches) continue;
			if (compoundClass) classes.push(compoundClass);
		}
	}

	const packet: ResolvedProps = {
		class: classes,
		...(motion !== undefined ? { motion } : {}),
		...attributes
	};

	// Room is checked BEFORE the snapshot (as in `classes.ts`): a full bucket would otherwise pay the
	// snapshot's arrays per call forever, on exactly the call sites hot enough to have filled it. The
	// snapshot's prop reads repeat ones the resolve above already made, so skipping them drops no
	// dependency.
	const bucket = variantMap ? variantMemo.get(def) : undefined;
	if (
		variantMap &&
		!compounds?.length &&
		(bond === null || bond === undefined) &&
		(bucket === undefined || bucket.length < VARIANT_BUCKET_LIMIT)
	) {
		// Snapshot the reads that decide the packet, one axis at a time — INCLUDING inactive axes,
		// which must still probe so a later activation misses instead of inheriting a packet that
		// never included them. A non-storable slot disqualifies the whole entry: a packet is never
		// partially memoized.
		let storable = true;
		const values: unknown[] = [];
		const slots: unknown[] = [];
		const propKeys: (string[] | undefined)[] = [];
		const propVals: (unknown[] | undefined)[] = [];
		for (const key of variantKeys) {
			const value = effectivePropValue(props, effectiveDefaults, key, overrides);
			values.push(value);
			if (value === undefined) {
				slots.push(undefined);
				propKeys.push(undefined);
				propVals.push(undefined);
				continue;
			}
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			const slot = (variantMap as any)[key]?.[value as string];
			slots.push(slot);
			if (slot === undefined || !storableVariantSlot(slot)) {
				storable = false;
				break;
			}
			if (typeof slot === 'object') {
				const keys: string[] = [];
				const vals: unknown[] = [];
				for (const prop in slot) {
					if (!Object.hasOwn(slot, prop)) continue;
					keys.push(prop);
					vals.push((slot as Record<string, unknown>)[prop]);
				}
				propKeys.push(keys);
				propVals.push(vals);
			} else {
				propKeys.push(undefined);
				propVals.push(undefined);
			}
		}
		if (storable) {
			// One freeze at store time, then served by reference: identical bytes per call, and
			// the downstream class merge can pointer-compare the `class` array instead of
			// re-walking it. Every consumer reads the packet; none mutate it.
			Object.freeze(packet);
			Object.freeze(classes);
			const entry: VariantMemoEntry = {
				keys: variantKeys,
				values,
				slots,
				propKeys,
				propVals,
				packet
			};
			if (bucket === undefined) variantMemo.set(def, [entry]);
			else bucket.push(entry);
		}
	}

	return packet;
}

type SelectorKeyCacheEntry = {
	compounds: ReadonlyArray<Record<string, unknown>> | undefined;
	keys: ReadonlySet<string>;
};

// Keyed on the `variants` map, NOT on the record that holds it. A preset record can be a fresh
// reference per resolve (entry factories may rebuild it), so caching on the record misses every
// time — measured at ~12% across every bonded layer when it did, since the miss allocates a Set
// per rendered part. The variants map inside the record is the reference that survives.
//
// `compounds` is validated as a sibling rather than keyed on, mirroring `presetDefCache`: a
// reactive entry can swap compounds while retaining the same map.
const selectorKeyCache = new WeakMap<object, SelectorKeyCacheEntry>();

/**
 * The prop names a variants definition reads as selectors.
 *
 * A selector is consumed presentation input, not DOM data: `<Button variant="primary">` picks a
 * class and must not also emit `variant="primary"` onto the element. The fold strips these from the
 * consumer layer only — preset and variant layers already have `PRESET_SKIP` —
 * so a prop the definition does not declare still reaches the element untouched.
 */
export function variantSelectorKeys(
	variantMap: Record<string, unknown> | undefined,
	compounds: ReadonlyArray<Record<string, unknown>> | undefined
): ReadonlySet<string> | undefined {
	// Nothing declares a selector, so nothing is consumed and the fold keeps its passthrough.
	const cacheKey = variantMap ?? compounds;
	if (!cacheKey) return undefined;

	const cached = selectorKeyCache.get(cacheKey);
	if (cached && cached.compounds === compounds) return cached.keys;

	const keys = new Set<string>();
	if (variantMap) for (const key in variantMap) keys.add(key);
	// Compounds match on props too, and may condition on a key no `variants` entry declares.
	if (compounds) {
		for (const compound of compounds) {
			for (const key in compound) if (key !== 'class') keys.add(key);
		}
	}

	selectorKeyCache.set(cacheKey, { compounds, keys });
	return keys;
}

type PresetDefCacheEntry = {
	class: ClassValue | undefined;
	compounds: Array<Record<string, unknown>> | undefined;
	defaults: Record<string, unknown> | undefined;
	definition: AnyVariantDefinition;
};

// A variants-map reference alone is not a complete cache key: reactive entries can change
// class/compounds/defaults while retaining that map. Validate every semantic sibling.
const presetDefCache = new WeakMap<object, PresetDefCacheEntry>();

function getOrBuildPresetDef(
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	presetVariants: Record<string, any>,
	presetClass: ClassValue | undefined,
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	presetCompounds: Array<Record<string, any>> | undefined,
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	presetDefaults: Record<string, any> | undefined
): AnyVariantDefinition {
	const cached = presetDefCache.get(presetVariants);
	if (
		cached &&
		cached.class === presetClass &&
		cached.compounds === presetCompounds &&
		cached.defaults === presetDefaults
	) {
		return cached.definition;
	}
	const definition = {
		class: presetClass ?? '',
		variants: presetVariants,
		compounds: presetCompounds ?? [],
		defaults: presetDefaults ?? {}
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
	} as any as AnyVariantDefinition;
	presetDefCache.set(presetVariants, {
		class: presetClass,
		compounds: presetCompounds,
		defaults: presetDefaults,
		definition
	});
	return definition;
}

export type ResolvedProps = Record<string, unknown>;

// Merges preset variant defs with local resolved variants; local wins, classes concatenated preset-first.
export function mergeVariants(
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	presetVariants: Record<string, any> | undefined,
	presetClass: ClassValue | undefined,
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	presetCompounds: Array<Record<string, any>> | undefined,
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	presetDefaults: Record<string, any> | undefined,
	localVariants: ResolvedProps | undefined,
	bond: Bond | null | undefined,
	props: Record<string, unknown>,
	overrides?: Record<string, unknown>
): ResolvedProps | undefined {
	if (!presetVariants && !localVariants) return undefined;

	if (presetVariants && !localVariants) {
		const variantDef = getOrBuildPresetDef(
			presetVariants,
			presetClass,
			presetCompounds,
			presetDefaults
		);
		return resolveVariants(variantDef, bond, props, overrides);
	}

	if (!presetVariants && localVariants) return localVariants;

	const presetVariantDef = getOrBuildPresetDef(
		// `presetVariants` is non-null in this branch (TS narrowing lost via `&&`).
		presetVariants as Record<string, unknown>,
		presetClass,
		presetCompounds,
		presetDefaults
	);
	const presetResolved = resolveVariants(presetVariantDef, bond, props, overrides);
	// `localVariants` is guaranteed non-null in this branch.
	const local = localVariants as ResolvedProps;

	const presetClasses = Array.isArray(presetResolved.class)
		? presetResolved.class
		: [presetResolved.class];
	const localClasses = Array.isArray(local.class) ? local.class : [local.class];
	const motion = mergeMotionConfig(extractMotion(presetResolved), extractMotion(local));

	return {
		...presetResolved,
		...local,
		class: [...presetClasses, ...localClasses].filter(Boolean),
		...(motion !== undefined ? { motion } : {})
	};
}

/**
 * A tagged local definition (`defineVariants(config)`) unwrapped to its definition object; a
 * function `config` is called with the Bond. An untagged function or a plain definition is
 * returned as-is. The one place a tagged definition is opened.
 */
export function unwrapVariantDef(variants: unknown, bond: unknown): unknown {
	if (typeof variants !== 'function' || !(VARIANT_DEF_TAG in variants)) return variants;
	const config = (variants as unknown as Record<symbol, unknown>)[VARIANT_DEF_TAG as never];
	return typeof config === 'function' ? config(bond) : config;
}

// Resolve local definitions inside the caller's tracking scope; functions may read live bond state.
export function resolveLocalVariants(
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	variants: any,
	bond: Bond | null | undefined,
	props: Record<string, unknown>
): ResolvedProps | undefined {
	if (!variants) return undefined;
	const definition = unwrapVariantDef(variants, bond);
	// An untagged function computes its own props.
	if (definition === variants && typeof variants === 'function') return variants(bond, props);
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	return resolveVariants(definition as any, bond, props);
}
