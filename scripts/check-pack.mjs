// Pack-content gate. Runs after package:build and asserts the publish tarball stays free of
// test/build artifacts and that every exports-map target actually resolves into it. The pack-time
// `files` negation list in package.json is the only thing that ever kept specs, stories and
// screenshot trees out of the published artifact; this turns that implicit filtering into an
// enforced contract. Uses `npm pack --dry-run --json --ignore-scripts` so prepack does not recurse.
// Keep the pattern set in lockstep with package.json's `files` list and scripts/prune-dist.mjs.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Growth ratchet, re-measured from the packed tarball on 2026-10-21 (1239 entries, 446 KiB packed,
// 1701 KiB unpacked, zero forbidden artifacts) after the `./vite` entry and the fusion recipes
// shipped; first set on 2026-09-21 at 1184 / 385 KiB / 1518 KiB. Any packaging change that
// reintroduces dead weight or a wholesale regression trips the gate. Headroom is ~15% on entries
// and packed size, ~25% on unpacked size.
const ENTRY_CEILING = 1425;
const PACKED_CEILING = 525_000; // bytes (tarball, not unpacked)
const UNPACKED_CEILING = 2_175_000; // bytes

// Test/build-only artifact classes that must never ship.
const FORBIDDEN = [
	/\.spec\./,
	/\.test\./,
	/\.stories\./,
	/\.type-test\./,
	/-test\.svelte/,
	/(^|\/)test\//,
	/__screenshots__/,
	/\.png$/,
	/\.map$/
];

const output = execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
	cwd: root,
	encoding: 'utf8',
	stdio: ['ignore', 'pipe', 'pipe']
});

const [summary] = JSON.parse(output);
const shipped = new Set(summary.files.map((file) => file.path));
const violations = [];

for (const file of summary.files) {
	if (FORBIDDEN.some((pattern) => pattern.test(file.path))) {
		violations.push(`forbidden artifact ships: ${file.path}`);
	}
}

if (summary.entryCount > ENTRY_CEILING) {
	violations.push(
		`entry count ${summary.entryCount} exceeds ceiling ${ENTRY_CEILING} (packaging regression?)`
	);
}
if (summary.unpackedSize > UNPACKED_CEILING) {
	violations.push(
		`unpacked size ${summary.unpackedSize} exceeds ceiling ${UNPACKED_CEILING} (packaging regression?)`
	);
}
if (summary.size > PACKED_CEILING) {
	violations.push(
		`packed size ${summary.size} exceeds ceiling ${PACKED_CEILING} (packaging regression?)`
	);
}

// Every exports-map target must resolve into the tarball.
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const mustShip = (target) => {
	const relative = target.replace(/^\.\//, '');
	if (!shipped.has(relative)) violations.push(`exports target missing from tarball: ${relative}`);
};
for (const [key, value] of Object.entries(pkg.exports)) {
	if (key === './components/*') {
		// The wildcard is exercised against the actual built surface, not by guessing family names.
		const publicPath = join(root, 'dist/public/components');
		if (statSync(publicPath, { throwIfNoEntry: false })?.isDirectory()) {
			const walk = (current) => {
				for (const entry of readdirSync(current)) {
					const full = join(current, entry);
					if (statSync(full).isDirectory()) walk(full);
					else mustShip('dist/public/components/' + full.slice(publicPath.length + 1));
				}
			};
			walk(publicPath);
		}
		continue;
	}
	if (typeof value === 'string') {
		mustShip(value);
	} else {
		for (const target of Object.values(value)) if (typeof target === 'string') mustShip(target);
	}
}

// The tarball must not grow unexpected top-level files.
for (const file of summary.files) {
	if (
		!file.path.startsWith('dist/') &&
		!['LICENSE', 'README.md', 'package.json'].includes(file.path)
	) {
		violations.push(`unexpected non-dist entry: ${file.path}`);
	}
}

if (violations.length > 0) {
	console.error(
		`[check-pack] ${violations.length} violation${violations.length === 1 ? '' : 's'}:`
	);
	for (const violation of violations) console.error(`  - ${violation}`);
	process.exit(1);
}

console.log(
	`[check-pack] ${summary.entryCount} entries, ${(summary.unpackedSize / 1024).toFixed(0)} KiB unpacked, ${(summary.size / 1024).toFixed(0)} KiB packed — tarball clean`
);
