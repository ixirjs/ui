import { BUILT_IN_PRESET_KEYS } from './manifest';

// A lazy Set, not `BUILT_IN_PRESET_KEYS.includes`: `mergePreset` runs per render that installs a
// preset, so a linear scan per key per render would sit on the hot path. Lazy so a production build,
// whose only callers are DEV-gated, keeps no module-top reference to the array and can drop it.
let knownPresetKeys: Set<string> | undefined;

/** Whether `key` is a preset slot the library itself ships. */
export function isBuiltInPresetKey(key: string): boolean {
	return (knownPresetKeys ??= new Set(BUILT_IN_PRESET_KEYS)).has(key);
}
