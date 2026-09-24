import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { expect, it } from 'vitest';

/**
 * The dependency-arrow ratchet (finding class C5 of the portal convergence design,
 * docs/architecture/portal.md): infrastructure layers — `kernel`, `attachments`, `utils`, `runes`,
 * `authoring`, `capability`, `preset` — may not import `components/`. Primitives live at the bottom;
 * infra reaching into a family folder is the layering inversion this exists to catch.
 *
 * The one historical arrow — `attachments/portal.svelte.ts` → `components/portal/mounting/port` —
 * was uncrossed on 2026-09-21 by relocating the `port` primitive to `utils/port`; the public
 * `components/portal` barrel re-exports it, so nothing downstream changed. A primitive that must
 * serve both infra and families rises to `utils`/`kernel`, as `port` did; it does not license the
 * arrow.
 *
 * Test-only files (`*.spec.ts`, `*.test.svelte`, `stories/`) are out of scope: exercising the
 * published surface is their job, and they live under `src/lib/test/**` for the family-facing ones.
 */

const SOURCE = join(process.cwd(), 'src/lib');
const INFRA_DIRS = ['kernel', 'attachments', 'utils', 'runes', 'authoring', 'capability', 'preset'];

function infraFiles(): string[] {
	const found: string[] = [];
	for (const dir of INFRA_DIRS) {
		const walk = (directory: string): void => {
			for (const entry of readdirSync(directory, { withFileTypes: true })) {
				const path = join(directory, entry.name);
				if (entry.isDirectory()) {
					if (entry.name !== 'stories' && entry.name !== '__snapshots__') walk(path);
				} else if (
					(entry.name.endsWith('.svelte') || entry.name.endsWith('.ts')) &&
					!entry.name.endsWith('.spec.ts') &&
					!entry.name.endsWith('.test.svelte') &&
					!entry.name.endsWith('.stories.svelte')
				) {
					found.push(path);
				}
			}
		};
		walk(join(SOURCE, dir));
	}
	return found;
}

// Comments are stripped before matching, so a file may SAY a components path without tripping the
// sensor — the reminder of what used to live there, e.g. the `port` relocation note.
function withoutComments(source: string): string {
	return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

const COMPONENTS_IMPORT = /from '(?:\$ixirjs\/ui|@ixirjs\/ui)\/components\//;

it('infrastructure never imports a family folder', () => {
	const offenders = infraFiles()
		.filter((path) => COMPONENTS_IMPORT.test(withoutComments(readFileSync(path, 'utf8'))))
		.map((path) => relative(SOURCE, path));

	expect(
		offenders,
		`Infrastructure importing components/ — a primitive belongs in utils/kernel, not an arrow:\n${offenders.join('\n')}`
	).toEqual([]);
});

it('each infra layer stays the bottom for the ones above it', () => {
	// The arrow is one-directional: families import infra, never the reverse. This second assertion
	// is the shallow reality check that the named infra dirs are all still real and searched.
	const counts: Array<[string, number]> = INFRA_DIRS.map((dir) => [
		dir,
		infraFiles().filter((p) => p.includes(`/${dir}/`)).length
	]);
	expect(counts.every(([, count]) => count > 0)).toBe(true);
});
