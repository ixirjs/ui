import { defaultPreset } from '$ixirjs/ui/preset/default';
import type {
	PresetEntry,
	PresetEntryRecord,
	PresetEntryValue,
	PresetModuleName
} from '$ixirjs/ui/preset';

const EMPTY_CONTEXT = Object.freeze({ bond: undefined, props: Object.freeze({}) });
const defaultRecords = new WeakMap<object, PresetEntryRecord>();

/**
 * The default preset's entry for `key`, resolved ONCE per process.
 *
 * Shared by the class-only lane (`klass()`) and the rich lane (`resolveEntry`): both used to treat a
 * function entry as reactive and call it per part per resolution, which for the library's own
 * `defaultPreset` is a factory returning the same frozen record every time.
 *
 * EVERY defaultPreset entry is cached here, class-only or variants-bearing. The identity check
 * `entry === defaultPreset[key]` is what makes that safe: defaultPreset's entries are built by the
 * `entry()`/`variantEntry()` helpers, which close over module constants and never read the Bond, so
 * evaluating one with `EMPTY_CONTEXT` once and serving the result by reference can never go stale.
 * That requires dropping the class-only carve-out this function started with — the four
 * variants-bearing shipped entries (button, alert, badge, toast) used to re-run their factory per
 * part per resolution, twice server-side (`simpleRecord`'s probe plus the real `resolveEntry` call)
 * and a second time on client mount, for a record that never varies. Only the record is cached
 * here: turning those variants into classes is `resolveVariants`' job, which stays reactive (its
 * memo engages only for Bond-less, statically-verifiable commits and still re-reads the props).
 *
 * Any other entry may read the Bond it is handed and is never cached here.
 */
export function simpleRecord(
	entry: PresetEntry | undefined,
	key: PresetModuleName
): PresetEntryRecord | undefined {
	if (!entry) return undefined;
	// A plain record is data, never a factory — hand it over as-is. (Defensive: every caller
	// pre-screens non-function entries before invoking this.)
	if (typeof entry !== 'function') return entry;
	if (entry !== defaultPreset[key]) return undefined;
	let record = defaultRecords.get(entry);
	if (!record) {
		const value = entry(EMPTY_CONTEXT as never);
		// The identity check above proves this is a defaultPreset entry — built by the `entry()`/
		// `variantEntry()` helpers, which return plain records and never a merged-layers object. The
		// guard is therefore unreachable for these entries; it exists to type the cached record,
		// not because this lane expects a merged value. A non-default entry is never cached here.
		if (!isPresetEntryRecord(value)) return undefined;
		record = value;
		defaultRecords.set(entry, record);
	}
	return record;
}

function isPresetEntryRecord(value: PresetEntryValue): value is PresetEntryRecord {
	return !('kind' in value);
}
