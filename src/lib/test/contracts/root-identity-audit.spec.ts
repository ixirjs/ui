import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Every Bond-owning root seeds its identity from `$props.id()`.
 *
 * The seed is what makes server output reproducible: without it a Bond falls back to
 * `generateId()`, a module-scoped counter that keeps incrementing across requests in a server
 * process, so the same component renders `ix47` on the server and `ix1` in the browser and every
 * element id derived from it mismatches on hydration.
 *
 * Every `*-root.svelte` is audited. A root that owns no Bond, and so derives no ids, is named
 * below with its reason; a new seedless root fails until it is named here.
 */
const SEEDLESS_ROOTS = new Map([
	['breadcrumb/breadcrumb-root.svelte', 'renders a <nav>; no Bond, no derived ids'],
	['list/list-root.svelte', 'shares only `presets` with its items; no Bond, no derived ids']
]);

const COMPONENTS = join(process.cwd(), 'src/lib/components');

function rootFiles(directory: string): string[] {
	const found: string[] = [];
	for (const entry of readdirSync(directory, { withFileTypes: true })) {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) found.push(...rootFiles(path));
		else if (entry.name.endsWith('-root.svelte')) found.push(path);
	}
	return found;
}

describe('bond root identity seeding', () => {
	const roots = rootFiles(COMPONENTS);

	it('finds the root modules to audit', () => {
		expect(roots.length).toBeGreaterThan(20);
	});

	it('names only seedless roots that exist', () => {
		const names = new Set(roots.map((path) => relative(COMPONENTS, path)));
		expect([...SEEDLESS_ROOTS.keys()].filter((name) => !names.has(name))).toEqual([]);
	});

	for (const path of roots) {
		const name = relative(COMPONENTS, path);
		if (SEEDLESS_ROOTS.has(name)) continue;

		it(`${name} seeds its Bond from $props.id()`, () => {
			expect(readFileSync(path, 'utf8')).toContain('$props.id()');
		});
	}
});
