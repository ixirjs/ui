// Post-build dist hygiene. The installed `svelte-package` has no filter hook — its `walk` emits
// every file under src/lib into dist, including colocated *.spec.* / *.test.* / *.stories.* /
// *.type-test.* files, docs.ts prose, examples/, __screenshots__ trees and the whole src/lib/test
// tree. Nothing down those paths is reachable from the package exports (api-contract verifies the zero diff), and the
// pack-time `files` negation list in package.json already keeps them out of the tarball. This
// cleanup simply stops carrying megabytes of dead build output on disk after svelte-package runs.
// Keep the pattern set in lockstep with package.json's `files` list and scripts/check-pack.mjs.
import { existsSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const dist = resolve('dist');

// Basename patterns for test-only / build-only artifacts.
const FORBIDDEN = [
	/\.spec\./,
	/\.test\./,
	/\.stories\./,
	/\.type-test\./,
	/-test\.svelte/,
	// A family's docs prose (`docs.ts`), read by the docs site and the MCP server only.
	/^docs\.(js|d\.ts)$/
];

// Whole directories svelte-package emits that never leave the checkout.
const FORBIDDEN_DIRS = new Set(['test', 'stories', 'examples', '__screenshots__']);

const doomed = (entry) =>
	FORBIDDEN_DIRS.has(entry) || FORBIDDEN.some((pattern) => pattern.test(entry));

/** @returns {string[]} every matching path under `dist`, ancestors first. */
const findVictims = () => {
	const victims = [];
	const walk = (current) => {
		for (const entry of readdirSync(current)) {
			const full = join(current, entry);
			if (statSync(full).isDirectory()) {
				if (doomed(entry)) {
					victims.push(full);
					continue;
				}
				walk(full);
			} else if (doomed(entry)) {
				victims.push(full);
			}
		}
	};
	if (existsSync(dist)) walk(dist);
	return victims;
};

const sizeOf = (dir) =>
	existsSync(dir)
		? readdirSync(dir, { recursive: true }).reduce((sum, entry) => {
				const stat = statSync(join(dir, entry));
				return stat.isDirectory() ? sum : sum + stat.size;
			}, 0)
		: 0;

/** Remove now-empty directories bottom-up, never the dist root. */
const pruneEmptyDirs = () => {
	const walk = (current) => {
		for (const entry of readdirSync(current)) {
			const full = join(current, entry);
			if (statSync(full).isDirectory()) walk(full);
		}
		if (current !== dist && readdirSync(current).length === 0) rmSync(current, { recursive: true });
	};
	if (existsSync(dist)) walk(dist);
};

const before = sizeOf(dist);
const victims = findVictims();
for (const victim of victims) {
	if (existsSync(victim)) rmSync(victim, { recursive: true, force: true });
}
pruneEmptyDirs();
const after = sizeOf(dist);

console.log(
	`pruned ${victims.length} build-only artifacts from dist (${(before / 1024).toFixed(0)} KiB -> ${(after / 1024).toFixed(0)} KiB)`
);
