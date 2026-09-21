/**
 * Resolve-lane functional A/B for the variants-commit memo: the exact pair of calls a
 * `<Button variant="primary" size="md">` pays per render — `mergeVariants` (memoized packet) then
 * `mergeClassesWithPreset` (downstream class merge). 100k resolutions per arm, interleaved rounds,
 * GC outside timing, min-round floors — the M5 diagnostic style, isolated from render machinery.
 *
 * Run: BENCH_ENTRY=test/perf/variant-lane-bench.ts BENCH_OUT=.bench-out/variant-lane \
 *        bunx vite build -c scripts/bench.vite.config.ts && node --expose-gc .bench-out/variant-lane/variant-lane-bench.js
 */
import { performance } from 'node:perf_hooks';
import { defaultPreset } from '$ixirjs/ui/preset/default';
import { mergeVariants } from '$ixirjs/ui/kernel/resolve/variants';
import { mergeClassesWithPreset } from '$ixirjs/ui/kernel/resolve/classes';
import type { ClassValue } from '$ixirjs/ui/utils';

const RESOLUTIONS = 100_000;
const ROUNDS = 7;
const WARMUP = 2;

// Evaluate the entry the way the kernel does (`resolveEntry` → `entry({ bond })`), so the record
// exists in both the pre-memo and post-memo trees — `simpleRecord` only returns variants-bearing
// entries since the commit, so it cannot be used to obtain it.
const entry = defaultPreset['button'];
const raw = typeof entry === 'function' ? entry({ bond: undefined } as never) : entry;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const record = raw as any as {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	variants?: Record<string, any> | undefined;
	class?: ClassValue | undefined;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	compounds?: Array<Record<string, any>> | undefined;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	defaults?: Record<string, any> | undefined;
};
// The user-class axis `mergeClassesWithPreset` keys on: a module literal at a hot call site.
const USER_BASE = ['button', 'disabled:bg-muted disabled:text-muted-foreground', '$preset'];

function measure(): number {
	const start = performance.now();
	// Steady state: same selectors every call — the case a page of same-variant buttons hits.
	const propsA = { variant: 'primary', size: 'md' };
	for (let i = 0; i < RESOLUTIONS; i++) {
		const merged = mergeVariants(
			record.variants,
			record.class,
			record.compounds,
			record.defaults,
			undefined,
			null,
			propsA
		);
		// Escape analysis across the pair: sink the merged class so neither call is elided.
		mergeClassesWithPreset(USER_BASE, undefined, merged?.class as ClassValue | undefined, true);
	}
	return performance.now() - start;
}

// Keys the merge memo on the USER_BASE first entry; equal across sides, so cache interference is
// identical... but both sides share this process round-robin — clear nothing, matching reality.
const floors: number[] = [];
for (let round = 0; round < ROUNDS; round++) {
	if (globalThis.gc) globalThis.gc();
	const ms = measure();
	if (round >= WARMUP) floors.push(ms);
	console.log(`  round ${round}: ${ms.toFixed(1)} ms`);
}

// Report the floor (min) across measured rounds — CPU-bound signal, scheduler interference above.
console.log(
	`resolve-lane 100k: floor ${Math.min(...floors).toFixed(1)} ms over ${ROUNDS - WARMUP} rounds`
);
