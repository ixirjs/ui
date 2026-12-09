// The "Preset Configuration" snippet on a component page, derived from the shipped default preset.
//
// Forty-three pages used to carry a hand-written `presetCode` string. Every one checked had drifted
// from `src/lib/preset/default.ts` — keys that no part resolves, classes from another library — and
// the docs, llms.txt and the MCP server all served it as *the* preset. Now the snippet is the real
// record, so it cannot drift.

import { defaultPreset } from '$ixirjs/ui/preset/default';
import { BUILT_IN_PRESET_KEYS, type BuiltInPresetName } from '$ixirjs/ui/preset/manifest';
import type { PresetEntryRecord } from '$ixirjs/ui/preset/types';

/**
 * Kept per ADR 0011 for presets that still set them; no shipped part resolves these. Lives here, not
 * in the manifest, because only the docs read it — the manifest's declarations are public surface.
 */
export const DEPRECATED_PRESET_KEYS: ReadonlySet<BuiltInPresetName> = new Set([
	'datagrid.sort-icon',
	'layer',
	'layer.inner',
	'progress',
	'root.portals',
	'stepper.step',
	'stepper.step.body',
	'stepper.step.content'
]);

// Key prefixes a family owns besides its own slug — the families whose keys predate their slug.
const EXTRA_PREFIXES: Record<string, readonly string[]> = {
	'date-picker': ['datepicker'],
	form: ['field'],
	kbd: ['shortcut'],
	tabs: ['tab']
};

/** Every non-deprecated preset key the family `slug` owns, in manifest order. */
export function presetKeysFor(slug: string): BuiltInPresetName[] {
	const heads = [slug, ...(EXTRA_PREFIXES[slug] ?? [])];
	return BUILT_IN_PRESET_KEYS.filter(
		(key) =>
			!DEPRECATED_PRESET_KEYS.has(key) &&
			heads.some((head) => key === head || key.startsWith(`${head}.`))
	);
}

/** The default record behind `key`. Every shipped entry is fixed data, so no Bond is needed. */
export function presetRecordFor(key: BuiltInPresetName): PresetEntryRecord {
	return defaultPreset[key]({ bond: null }) as PresetEntryRecord;
}

/** A `setPreset({ … })` snippet restating the family's default classes, or undefined if it has none. */
export function presetCodeFor(slug: string): string | undefined {
	const entries = presetKeysFor(slug)
		.map((key) => [key, presetRecordFor(key)] as const)
		.filter(([, record]) => classOf(record) || record.variants);
	if (!entries.length) return undefined;

	const body = entries
		.map(([key, record]) => {
			const fields = [`class: ${quote(classOf(record))}`];
			if (record.variants) fields.push(`variants: ${literal(record.variants, 2)}`);
			if (record.defaults) fields.push(`defaults: ${literal(record.defaults, 2)}`);
			return `\t${quoteKey(key)}: () => ({\n\t\t${fields.join(',\n\t\t')}\n\t})`;
		})
		.join(',\n');
	return `import { setPreset } from '@ixirjs/ui/preset';\n\nsetPreset({\n${body}\n});`;
}

function classOf(record: PresetEntryRecord): string {
	return ([record.class] as unknown[]).flat(Infinity).filter(Boolean).join(' ');
}

const quote = (value: string) => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const quoteKey = (key: string) => (/^[a-z_$][\w$]*$/i.test(key) ? key : quote(key));

// A TS object literal for the plain data in `variants` / `defaults`.
function literal(value: unknown, depth: number): string {
	if (typeof value === 'string') return quote(value);
	if (Array.isArray(value)) return quote(classOf({ class: value }));
	if (!value || typeof value !== 'object') return String(value);
	const pad = '\t'.repeat(depth + 1);
	const items = Object.entries(value).map(
		([key, inner]) => `${pad}${quoteKey(key)}: ${literal(inner, depth + 1)}`
	);
	return `{\n${items.join(',\n')}\n${'\t'.repeat(depth)}}`;
}
