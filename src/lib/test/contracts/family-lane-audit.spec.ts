import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { expect, it } from 'vitest';
import { defaultPreset } from '$ixirjs/ui/preset/default';
import type { PresetEntryRecord } from '$ixirjs/ui/preset';
import { LANE_TRIAGE, type LaneTriageEntry } from './lane-triage';

/**
 * The lane audit: every generic-lane part in the shipped library must be a named, justified entry
 * in `LANE_TRIAGE` — a `layer` or `variantProps` sliding onto a hot part, or a preset growing a
 * variant dimension, is a test failure, not a silent drift.
 *
 * Classification mirrors the runtime (`kernel.svelte.ts` `staticEntry` and `#resolve()`'s
 * `useStatic`): a part takes the static lane iff its preset record is class-only
 * (`simpleRecord`-resolved from the shipped `defaultPreset`), it declares no `variantProps`, and its
 * `layer` — if any — yields `undefined`. A layer that is a plain optional-slot read
 * (`() => bond.props.presets?.body`, `() => presetLayer`) is unset unless a consumer fills the slot,
 * so it is NOT a cause: filling it is a consumer-driven runtime fact, like a caller's
 * `preset`/`variants`/`defaults` props, which no static scan can see and are out of scope by design.
 * Any other layer — an object literal, a block body, a call — is presumed to always yield, and
 * stays a cause. Record shape is read live from `defaultPreset` (the baseline the benches measure).
 */

const SOURCE = join(process.cwd(), 'src/lib');
const COMPONENTS = join(SOURCE, 'components');

function componentFiles(): string[] {
	const out: string[] = [];
	const walk = (dir: string): void => {
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			const path = join(dir, entry.name);
			if (entry.isDirectory()) {
				if (entry.name !== 'stories') walk(path);
			} else if (entry.name.endsWith('.svelte') || entry.name.endsWith('.ts')) out.push(path);
		}
	};
	walk(COMPONENTS);
	return out;
}

type Call = {
	/** Relative path from `src/lib`. */
	file: string;
	/** 1-based line of the `Kernel.element(` call. */
	line: number;
	/** The spec argument text (everything after the first top-level comma). */
	spec: string;
};

/** If `i` points at a line or block comment, return the index just past it; else `i`. */
function skipComment(source: string, i: number): number {
	if (source[i] !== '/') return i;
	if (source[i + 1] === '/') {
		const end = source.indexOf('\n', i);
		return end === -1 ? source.length : end;
	}
	if (source[i + 1] === '*') {
		const end = source.indexOf('*/', i + 2);
		return end === -1 ? source.length : end + 2;
	}
	return i;
}

/** Index of the bracket matching the one at `open` (quote-, escape- and comment-aware). */
function matchBracket(source: string, open: number): number {
	const opener = source[open];
	const closer = opener === '(' ? ')' : opener === '{' ? '}' : ']';
	let depth = 0;
	let quote: string | null = null;
	for (let i = open; i < source.length; i++) {
		const ch = source[i];
		if (quote) {
			if (ch === '\\') i++;
			else if (ch === quote) quote = null;
			continue;
		}
		if (ch === '"' || ch === "'" || ch === '`') {
			quote = ch;
		} else if (ch === '(' || ch === '{' || ch === '[' || ch === ')' || ch === '}' || ch === ']') {
			if (ch === opener) depth++;
			else if (ch === closer && --depth === 0) return i;
		} else if (ch === '/') {
			const next = skipComment(source, i);
			if (next !== i) i = next - 1;
		}
	}
	return -1;
}

/** Index of the first comma at the call's own depth inside `(open, close)`. */
function firstTopLevelComma(source: string, open: number, close: number): number {
	let depth = 0;
	let quote: string | null = null;
	for (let i = open + 1; i < close; i++) {
		const ch = source[i];
		if (quote) {
			if (ch === '\\') i++;
			else if (ch === quote) quote = null;
			continue;
		}
		if (ch === '"' || ch === "'" || ch === '`') quote = ch;
		else if (ch === '(' || ch === '{' || ch === '[') depth++;
		else if (ch === ')' || ch === '}' || ch === ']') depth--;
		else if (ch === ',' && depth === 0) return i;
		else if (ch === '/' && quote === null) {
			const next = skipComment(source, i);
			if (next !== i) i = next - 1;
		}
	}
	return -1;
}

function findCalls(source: string, file: string): Call[] {
	const calls: Call[] = [];
	const re = /Kernel\.element\s*\(/g;
	let match: RegExpExecArray | null;
	while ((match = re.exec(source))) {
		const open = source.indexOf('(', match.index);
		const close = matchBracket(source, open);
		if (close === -1) continue;
		const comma = firstTopLevelComma(source, open, close);
		const line = source.slice(0, match.index).split('\n').length;
		calls.push({
			file,
			line,
			spec: comma === -1 ? '' : source.slice(comma + 1, close)
		});
	}
	return calls;
}

function withoutComments(text: string): string {
	return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

function hasSpecKey(spec: string, key: string): boolean {
	return new RegExp(`(^|[,\\{])\\s*${key}\\s*:`).test(withoutComments(spec));
}

/** The value text of a top-level-ish `key:` in the spec (up to the next comma or closing bracket at
 * its own depth), or `undefined` when the key is absent. */
function specValue(spec: string, key: string): string | undefined {
	const text = withoutComments(spec);
	const match = new RegExp(`(^|[,\\{])\\s*${key}\\s*:`).exec(text);
	if (!match) return undefined;
	let depth = 0;
	let quote: string | null = null;
	const start = match.index + match[0].length;
	for (let i = start; i < text.length; i++) {
		const ch = text[i];
		if (quote) {
			if (ch === '\\') i++;
			else if (ch === quote) quote = null;
			continue;
		}
		if (ch === '"' || ch === "'" || ch === '`') quote = ch;
		else if (ch === '(' || ch === '{' || ch === '[') depth++;
		else if (ch === ')' || ch === '}' || ch === ']') {
			if (depth-- === 0) return text.slice(start, i).trim();
		} else if (ch === ',' && depth === 0) return text.slice(start, i).trim();
	}
	return text.slice(start).trim();
}

/**
 * A layer thunk that only READS an optional slot — `() => a?.b.c`, `() => x ?? y?.z`, optionally
 * cast — yields `undefined` until a consumer fills that slot, so the part keeps the static lane.
 */
function isSlotRead(layer: string): boolean {
	const body = /^\(\)\s*=>\s*([\s\S]*)$/.exec(layer)?.[1];
	// A call (`pick(bond)`) computes a value; only grouping parentheses may be stripped below.
	if (body === undefined || /[\w$\]]\s*\(/.test(body)) return false;
	const bare = body
		.replace(/\s+as\s+(\{[^}]*\}|[\w$.]+(\s*\|\s*[\w$.]+)*)/g, '')
		.replace(/[()]/g, '')
		.trim();
	return /^[A-Za-z_$][\w$]*(\??\.[A-Za-z_$][\w$]*)*(\s*\?\?\s*[A-Za-z_$][\w$]*(\??\.[A-Za-z_$][\w$]*)*)*$/.test(
		bare
	);
}

/**
 * A literal `preset: '…'` inside the spec, a template-literal family key
 * (`preset: \`${bond.name}.body\`` → normalized to `<name>.body`), or the file's destructured
 * `preset: key = '…'` default for a plain identifier preset.
 */
function presetKeyFor(source: string, spec: string): string | undefined {
	const literal = /\bpreset\s*:\s*['"]([^'"]+)['"]/.exec(spec);
	if (literal) return literal[1];
	const familyKey = /\bpreset\s*:\s*`\$\{[^}]*\}\.([\w.]+)`/.exec(spec);
	if (familyKey) return `<name>.${familyKey[1]}`;
	const identifier = /\bpreset\s*:\s*([A-Za-z_$][\w$.]*)/.exec(spec);
	if (!identifier) return undefined;
	const propDefault = /\bpreset\s*:\s*[A-Za-z_$][\w$.]*\s*=\s*['"]([^'"]+)['"]/.exec(source);
	return propDefault?.[1];
}

function recordFor(preset: string | undefined): PresetEntryRecord | undefined {
	if (!preset) return undefined;
	const entry = (defaultPreset as Record<string, unknown>)[preset];
	if (typeof entry !== 'function') return undefined;
	const value = entry({ bond: undefined } as never) as unknown;
	return value && typeof value === 'object' && !('kind' in (value as object))
		? (value as PresetEntryRecord)
		: undefined;
}

type Cause = 'preset.variants' | 'preset.compounds' | 'spec.layer' | 'spec.variantProps';
type Lane = 'static' | 'generic' | 'unknown';

type Classified = {
	file: string;
	line: number;
	preset: string | undefined;
	lane: Lane;
	causes: Cause[];
};

function classify(call: Call, preset: string | undefined): Classified {
	const causes: Cause[] = [];
	const layer = specValue(call.spec, 'layer');
	if (layer !== undefined && !isSlotRead(layer)) causes.push('spec.layer');
	if (hasSpecKey(call.spec, 'variantProps')) causes.push('spec.variantProps');
	const record = recordFor(preset);
	if (record?.variants) causes.push('preset.variants');
	if (record?.compounds) causes.push('preset.compounds');
	if (causes.length > 0)
		return { file: call.file, line: call.line, preset, lane: 'generic', causes };
	if (!preset) return { file: call.file, line: call.line, preset, lane: 'unknown', causes };
	return { file: call.file, line: call.line, preset, lane: 'static', causes };
}

function classifiedParts(): Classified[] {
	const parts: Classified[] = [];
	for (const path of componentFiles()) {
		const source = readFileSync(path, 'utf8');
		const file = relative(COMPONENTS, path);
		for (const call of findCalls(source, file)) {
			const preset = presetKeyFor(source, call.spec);
			parts.push(classify(call, preset));
		}
	}
	return parts;
}

function format(entry: Classified): string {
	return `${entry.file}:${entry.line} (preset: ${entry.preset ?? '<none>'}; causes: ${entry.causes.length > 0 ? entry.causes.join(', ') : '-'})`;
}

const keyOf = (entry: Classified) => `${entry.file}#${entry.preset ?? '<none>'}`;
const triageKeyOf = (entry: LaneTriageEntry) => `${entry.part}#${entry.preset}`;

it('keeps every generic-lane part on the triage — no silent fall-off', () => {
	const generic = classifiedParts().filter((p) => p.lane === 'generic');
	const triaged = new Set(LANE_TRIAGE.map(triageKeyOf));
	const missing = generic.filter((p) => !triaged.has(keyOf(p)));

	expect(
		missing,
		`Generic-lane parts missing from lane-triage.ts:\n${missing.map(format).join('\n')}`
	).toEqual([]);
});

it('triage entries stay honest — none stale, none unjustified', () => {
	const current = new Map(
		classifiedParts()
			.filter((p) => p.lane === 'generic')
			.map((p) => [keyOf(p), p])
	);

	const stale = LANE_TRIAGE.filter((entry) => {
		const part = current.get(triageKeyOf(entry));
		return !part || part.lane !== 'generic';
	}).map((e) => triageKeyOf(e));
	expect(
		stale,
		`Stale lane-triage entries (part no longer generic, or preset changed):\n${stale.join('\n')}`
	).toEqual([]);

	const unjustified = LANE_TRIAGE.filter((e) => e.verdict === 'unjustified').map((e) =>
		triageKeyOf(e)
	);
	expect(
		unjustified,
		`Unjustified lane-triage entries (must be resolved or the gate blocks):\n${unjustified.join('\n')}`
	).toEqual([]);
});

it('every triage justification resolves to a real comment or doc section', () => {
	const bad = LANE_TRIAGE.filter((entry) => !refResolves(entry.ref)).map(
		(e) => `${triageKeyOf(e)} → ${e.ref}`
	);
	expect(bad, `Lane-triage refs that do not resolve:\n${bad.join('\n')}`).toEqual([]);
});

/**
 * A code ref resolves when the file carries a `lane-justification:` marker comment anywhere in it;
 * a docs ref (optionally `#section`) resolves by presence. Content-anchored on purpose: the old
 * `path:line` form went stale whenever an edit above the justification comment shifted its line —
 * that churn bit the triage four times across the portal review rounds, and this is what ended it.
 */
function refResolves(ref: string): boolean {
	const requested = ref.split('#')[0];
	if (!requested) return false;
	const stripped = requested.replace(/^src\//, '');
	const candidates = [join(SOURCE, stripped), join(process.cwd(), requested)];
	const path = candidates.find((candidate) => existsSync(candidate));
	if (!path) return false;
	if (path.startsWith(join(process.cwd(), 'docs'))) return true;
	return /\/\/\s*lane-justification:/.test(readFileSync(path, 'utf8'));
}

it('treats only an optional-slot read as a layer that can stay unset', () => {
	for (const read of [
		'() => bond.props.presets?.body',
		'() => presetLayer',
		'() => presetLayer ?? bond.props.presets?.content',
		'() => restProps.presetLayer as PresetLike | undefined',
		'() => (restProps as { presetLayer?: PresetLike }).presetLayer'
	])
		expect(isSlotRead(read), read).toBe(true);
	for (const built of [
		'() => ({ class: bond.isOpen ? "a" : "b" })',
		'() => {\n return x; }',
		'options.instance',
		'() => layers[bond.name]',
		'() => pick(bond)'
	])
		expect(isSlotRead(built), built).toBe(false);
});
