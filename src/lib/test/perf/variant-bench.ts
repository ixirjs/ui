/**
 * Marginal SSR cost of the families whose defaultPreset entries carry variants (`variantEntry`):
 * Button, Alert, Badge, Toast — the ONLY preset surface the variants-commit memo (`variants.ts`)
 * can serve. The eight `bench:ssr` layers render class-only presets, so none of them can exercise
 * it (measured: the memo probe never engages there); this bench exists to measure and gate the
 * memo's actual customers.
 *
 * Usage:
 *   bun run bench:variant              report + gate against src/lib/test/perf/variant-baseline.json
 *   bun run bench:variant -- --update  rewrite the baseline from this run
 *   bun run bench:variant -- --no-gate report only
 *
 * Method mirrors `ssr-bench.ts`: floor each endpoint across rounds, then take the slope; layers
 * interleaved so drift hits each equally; output fingerprints compared against history. The µs
 * budget is machine-specific (15% + 3 µs, the ssr tolerance band); the fingerprint axis is
 * machine-independent and always checked — the memo must never change rendered output.
 */
import { render } from 'svelte/server';
import { createHash } from 'node:crypto';
import { cpus } from 'node:os';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import Ablation, { type VariantLayer } from './variant-ablation.test.svelte';

const LAYERS: VariantLayer[] = ['button', 'button-explicit', 'badge', 'alert', 'toast'];
const LOW = 50;
const HIGH = 400;
const ITERATIONS = 8;
const ROUNDS = 12;
const WARMUP_ROUNDS = 3;
// Same tolerance philosophy as `bench:ssr`: a small win cannot be proven run-to-run, and drift is
// largely fixed (~3 µs) regardless of layer size. This gate catches the memo disappearing, not a
// 2% wobble.
const MICROS_TOLERANCE = 0.15;
const MICROS_ALLOWANCE = 3;
const BASELINE_PATH = join(process.cwd(), 'src/lib/test/perf/variant-baseline.json');

const args = new Set(process.argv.slice(2));
const UPDATE = args.has('--update');
const GATE = !args.has('--no-gate') && !UPDATE;

type LayerBaseline = { micros: number; bytesPerUnit: number; sha: string };
type Baseline = {
	machine: string;
	node: string;
	recorded: string;
	layers: Record<string, LayerBaseline>;
};

const body = (layer: VariantLayer, n: number) => render(Ablation, { props: { layer, n } }).body;

function renderMs(layer: VariantLayer, n: number): number {
	const start = performance.now();
	for (let i = 0; i < ITERATIONS; i++) {
		// `.body` is a lazy getter; the read must stay inside the timed region.
		if (body(layer, n).length === 0) throw new Error(`empty render for layer "${layer}"`);
	}
	return (performance.now() - start) / ITERATIONS;
}

function fingerprint(layer: VariantLayer): { bytesPerUnit: number; sha: string } {
	const html = body(layer, 3);
	return {
		bytesPerUnit: Math.round(html.length / 3),
		sha: createHash('sha256').update(html).digest('hex').slice(0, 12)
	};
}

// Floor each ENDPOINT across rounds, then take the slope — the ssr-bench discipline.
const floorLow = new Map<VariantLayer, number>();
const floorHigh = new Map<VariantLayer, number>();
for (let round = 0; round < ROUNDS; round++) {
	for (const layer of LAYERS) {
		const low = renderMs(layer, LOW);
		const high = renderMs(layer, HIGH);
		if (round < WARMUP_ROUNDS) continue;
		floorLow.set(layer, Math.min(floorLow.get(layer) ?? Infinity, low));
		floorHigh.set(layer, Math.min(floorHigh.get(layer) ?? Infinity, high));
	}
}

const measured: Record<string, LayerBaseline> = {};
for (const layer of LAYERS) {
	measured[layer] = {
		micros: Number(
			(((floorHigh.get(layer)! - floorLow.get(layer)!) * 1000) / (HIGH - LOW)).toFixed(2)
		),
		...fingerprint(layer)
	};
}

const baseline = readBaseline();

console.log('\nSSR marginal cost by variant-bearing family (lower is better)\n');
for (const layer of LAYERS) {
	const row = measured[layer]!;
	console.log(
		`  ${layer.padEnd(16)} ${row.micros.toFixed(2).padStart(7)} µs  per unit  ` +
			`${String(row.bytesPerUnit).padStart(4)} B/unit  sha=${row.sha}${compareNote(layer)}`
	);
}
console.log('');

if (UPDATE) {
	const next: Baseline = {
		machine: `${cpus()[0]?.model ?? 'unknown'} ×${cpus().length}`,
		node: process.version,
		recorded: new Date().toISOString().slice(0, 10),
		layers: measured
	};
	writeFileSync(BASELINE_PATH, JSON.stringify(next, null, '\t') + '\n');
	console.log(`baseline updated → ${BASELINE_PATH}\n`);
	process.exit(0);
}

if (!baseline) {
	console.log('no baseline recorded — run with `-- --update` to record one\n');
	process.exit(0);
}

const failures: string[] = [];
for (const layer of LAYERS) {
	const now = measured[layer]!;
	const was = baseline.layers[layer];
	if (!was) {
		failures.push(`${layer}: no baseline entry`);
		continue;
	}
	if (now.sha !== was.sha || now.bytesPerUnit !== was.bytesPerUnit) {
		failures.push(
			`${layer}: output changed — ${was.bytesPerUnit} B/sha=${was.sha} → ${now.bytesPerUnit} B/sha=${now.sha}`
		);
	}
	const budget = was.micros * (1 + MICROS_TOLERANCE) + MICROS_ALLOWANCE;
	if (GATE && now.micros > budget) {
		failures.push(
			`${layer}: ${now.micros.toFixed(2)} µs exceeds budget ${budget.toFixed(2)} µs (baseline ${was.micros.toFixed(2)})`
		);
	}
}

if (failures.length > 0) {
	console.error('bench:variant gate FAILED');
	for (const failure of failures) console.error(`  ✗ ${failure}`);
	console.error(
		`\nbaseline recorded ${baseline.recorded} on ${baseline.machine} (${baseline.node}).` +
			'\nRe-run with `-- --no-gate` on a different machine, or `-- --update` to accept these numbers.\n'
	);
	process.exit(1);
}

console.log(`gate OK — baseline ${baseline.recorded}, ${baseline.machine}\n`);

function readBaseline(): Baseline | undefined {
	try {
		return JSON.parse(readFileSync(BASELINE_PATH, 'utf8')) as Baseline;
	} catch {
		return undefined;
	}
}

function compareNote(layer: VariantLayer): string {
	const was = baseline?.layers[layer];
	if (!was) return '';
	const change = ((measured[layer]!.micros - was.micros) / was.micros) * 100;
	if (Math.abs(change) < 1) return '';
	return `  ${change > 0 ? '+' : ''}${change.toFixed(0)}%`;
}
