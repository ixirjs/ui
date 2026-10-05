import { simpleRecords } from '$ixirjs/ui/preset/simple-entry';
import { presetEntryLayers } from '$ixirjs/ui/preset/context.svelte';
import type { PresetEntry, PresetEntryRecord } from '$ixirjs/ui/preset';
import { mergePresetRecords, resolvePreset } from './preset';

/** `null`: a merged entry already probed and found to have a reactive side. */
const mergedRecords = new WeakMap<PresetEntry, PresetEntryRecord | null>();

/**
 * The fixed record behind `entry`, when it has one — served by reference, never by calling it.
 *
 * Shared by the class-only lane (`klass()`) and the rich lane (`resolveEntry`): both used to treat a
 * function entry as reactive and call it per part per resolution, which for the library's own
 * `defaultPreset` is a factory returning the same frozen record every time.
 *
 * A factory qualifies only when its author registered it in `simpleRecords` — `defaultPreset`'s
 * `entry()`/`variantEntry()` helpers, which close over module constants and never read the Bond. A
 * look-alike `() => ({ class: [] })` is not registered and stays reactive: nothing at runtime can
 * prove an arbitrary function ignores the Bond. Registration, not `entry === defaultPreset[key]`, is
 * what keeps the kernel from importing (and so pinning) `defaultPreset`. Only the record is served
 * here: turning variants into classes is `resolveVariants`' job, which stays reactive.
 *
 * A theme merged over it (`installPreset`/`setPreset` → `mergePresetEntries`) qualifies when BOTH
 * sides do, recursively: merged once, with the same `mergePresetRecords([a, b])` grouping the
 * prepared entry uses per resolve, so the output is unchanged and the record is reference-stable —
 * a themed app keeps the static lane and its `staticBaseCache` hits.
 */
export function simpleRecord(entry: PresetEntry | undefined): PresetEntryRecord | undefined {
	if (!entry) return undefined;
	// A plain record is data, never a factory — hand it over as-is.
	if (typeof entry !== 'function') return entry;
	return simpleRecords.get(entry) ?? mergedRecord(entry);
}

function mergedRecord(entry: PresetEntry): PresetEntryRecord | undefined {
	const cached = mergedRecords.get(entry);
	if (cached !== undefined) return cached ?? undefined;
	const pair = presetEntryLayers(entry);
	if (!pair) return undefined;
	const a = sideRecord(pair[0]);
	const b = a && sideRecord(pair[1]);
	const record = a && b ? Object.freeze(mergePresetRecords([a, b])!) : null;
	mergedRecords.set(entry, record);
	return record ?? undefined;
}

// A non-function side may itself be an explicit merged-layer value; resolve it as the prepared
// entry does.
function sideRecord(side: PresetEntry): PresetEntryRecord | undefined {
	return typeof side === 'function' ? simpleRecord(side) : resolvePreset(side);
}
