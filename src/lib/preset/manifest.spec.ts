import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILT_IN_PRESET_KEYS } from './manifest';
import { profiles } from '$ixirjs/ui/components/overlay/popup/profiles';

function productionFiles(directory: string): string[] {
	const files: string[] = [];
	for (const name of readdirSync(directory)) {
		const path = join(directory, name);
		if (statSync(path).isDirectory()) files.push(...productionFiles(path));
		else if (/\.(?:svelte|ts)$/.test(name) && !/\.(?:spec|test|stories|bench)\./.test(name)) {
			files.push(path);
		}
	}
	return files;
}

function declaredFallbacks(): string[] {
	const components = join(dirname(fileURLToPath(import.meta.url)), '../components');
	const keys = new Set<string>();
	const patterns = [
		/mergePresetProps\([^,]+,\s*['"]([^'"]+)['"]/g,
		/\bpreset\s*:\s*[A-Za-z_$][\w$]*\s*=\s*['"]([^'"]+)['"]/g,
		/\bpreset\s*=\s*['"]([^'"]+)['"]/g,
		/\bpreset\s*:\s*['"]([^'"]+)['"]/g,
		/\bpreset\s*\?\?\s*['"]([^'"]+)['"]/g
	];
	for (const file of productionFiles(components)) {
		const source = readFileSync(file, 'utf8');
		for (const pattern of patterns) {
			for (const match of source.matchAll(pattern)) keys.add(match[1]!);
		}
	}
	return [...keys].filter((key) => /^[a-z]/.test(key)).sort();
}

// Popup parts key their preset off the Bond at runtime (`${bond.name}.<part>`), which the static
// scan above cannot see. Enumerate what each profile's namespace renders instead.
function popupRuntimeKeys(): string[] {
	// Parts a family renders with its own static key instead (scanned above), or does not expose.
	const exempt = new Set([
		'date-picker.trigger', // `datepicker.trigger`
		'date-picker.content', // `datepicker.calendar`
		'popover-dialog.indicator' // not in the PopoverDialog namespace
	]);
	const keys: string[] = [];
	for (const profile of Object.values(profiles)) {
		const parts = ['trigger', 'content', 'tail', 'indicator'];
		if (profile.collection) parts.push('item');
		if (profile.selection) parts.push('value', 'placeholder', 'query');
		if (profile.customSelections) parts.push('control');
		for (const part of parts) keys.push(`${profile.name}.${part}`);
	}
	return keys.filter((key) => !exempt.has(key));
}

describe('built-in preset manifest', () => {
	it('is sorted and unique', () => {
		const keys = [...BUILT_IN_PRESET_KEYS];
		expect(keys).toEqual([...new Set(keys)].sort());
	});

	it('contains every statically declared production preset fallback', () => {
		const manifest = new Set<string>(BUILT_IN_PRESET_KEYS);
		expect(declaredFallbacks().filter((key) => !manifest.has(key))).toEqual([]);
	});

	it('contains every key a popup profile resolves at runtime', () => {
		const manifest = new Set<string>(BUILT_IN_PRESET_KEYS);
		expect(popupRuntimeKeys().filter((key) => !manifest.has(key))).toEqual([]);
	});
});
