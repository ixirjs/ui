import type { PresetEntry, PresetEntryRecord } from './types';

/**
 * @internal Factory entries whose record is fixed at module scope, mapped to that record.
 *
 * Written by `preset/default.ts`'s `entry()`/`variantEntry()` helpers, which close over a frozen
 * record and never read the Bond, so serving the record by reference can never go stale. Read by the
 * kernel's `simpleRecord`. Lives apart from `default.ts` so the kernel does not import (and pin into
 * every bundle) `defaultPreset` itself: an app that never installs it drops it.
 */
export const simpleRecords = new WeakMap<PresetEntry, PresetEntryRecord>();
