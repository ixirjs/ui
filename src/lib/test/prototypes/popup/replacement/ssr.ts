import { render } from 'svelte/server';
import { fixtures, type Fixture } from './fixtures';
import reference from './ssr-reference.json';

export function renderFixture(fixture: Fixture) {
	const output = render(fixture.component, { props: fixture.props ?? {}, idPrefix: 'parity-' });
	return { body: output.body, head: output.head };
}
/**
 * Deliberate ARIA corrections made after the freeze. They are applied to the frozen text instead of
 * re-capturing it, so every other byte stays pinned to the pre-removal build and each delta is named.
 * - select: the trigger is an APG select-only combobox (it keeps focus and names the option).
 * - tooltip: the trigger is described by its tooltip, not a control for a popup.
 * - every family (PORTAL_HOST): PortalHost renders PortalRoot/PortalInner by direct import, not
 *   through the `Portal.*` namespace, so the dynamic-component block anchors around them are gone;
 *   the elements are unchanged.
 * - CONTENT_GATE (2026-10-22, reviewed with the user): `Popover.Content` mounts its surface through
 *   one render tag, so a lazy profile (Popover, Tooltip) builds it only on first open. An eager family
 *   gains that tag's one anchor; a closed tooltip renders no surface, so its block markers go; the
 *   date-picker's inner block close becomes the anchor. Elements, attributes and ids are unchanged.
 */
const PORTAL_HOST: [from: string, to: string] = [
	'<!--[--><!--$parity--s3--><div class="border-border portal-root pointer-events-none absolute inset-0" id="root.l0"><!--[--><div class="border-border relative size-full" id="portal-inner-root.l0"><!----></div><!--]--><!----></div><!--]-->',
	'<!--$parity--s3--><div class="border-border portal-root pointer-events-none absolute inset-0" id="root.l0"><div class="border-border relative size-full" id="portal-inner-root.l0"><!----></div><!----></div><!---->'
];

const GATE_ANCHOR: [from: string, to: string] = [
	'-><!----></div><!---',
	'-><!----><!----></div><!---'
];
const CONTENT_GATE: Record<string, [from: string, to: string][]> = {
	popover: [GATE_ANCHOR],
	'dropdown-menu': [GATE_ANCHOR],
	select: [GATE_ANCHOR],
	'context-menu': [GATE_ANCHOR],
	combobox: [['----><!----></div><!----><', '----><!----><!----></div><!----><']],
	tooltip: [['[--><!----><!--]', '']],
	'date-picker': [[']--><!--]--><!--', ']--><!----><!--]--><!--']]
};

const INTENDED: Record<string, [from: string, to: string][]> = {
	select: [['role="button"', 'role="combobox"'], ...CONTENT_GATE.select!],
	tooltip: [
		[' aria-expanded="false" aria-disabled="false" aria-haspopup="dialog"', ''],
		...CONTENT_GATE.tooltip!
	],
	popover: CONTENT_GATE.popover!,
	'dropdown-menu': CONTENT_GATE['dropdown-menu']!,
	'context-menu': CONTENT_GATE['context-menu']!,
	combobox: CONTENT_GATE.combobox!,
	'date-picker': CONTENT_GATE['date-picker']!
};

/** Frozen pre-removal HTML, not a retained implementation or a self-comparison. */
export function samples() {
	return fixtures.map((fixture) => {
		const saved = reference.find((entry) => entry.name === fixture.name)!;
		const body = [PORTAL_HOST, ...(INTENDED[fixture.name] ?? [])].reduce(
			(html, [from, to]) => html.replace(from, to),
			saved.body
		);
		return {
			name: fixture.name,
			reference: { body, head: saved.head },
			candidate: renderFixture(fixture)
		};
	});
}
const median = (values: number[]) =>
	[...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]!;
export function timings(rounds = 7, iterations = 50) {
	return fixtures.map((fixture) => {
		for (let n = 0; n < 20; n++) renderFixture(fixture);
		const times = [];
		for (let round = 0; round < rounds; round++) {
			const start = performance.now();
			for (let n = 0; n < iterations; n++) renderFixture(fixture);
			times.push(((performance.now() - start) * 1000) / iterations);
		}
		return { name: fixture.name, microseconds: median(times) };
	});
}
