import { beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Probe, {
	capturedBond,
	resetCapturedBond
} from '$ixirjs/ui/test/components/popover/popover-reference-probe.test.svelte';

const rectAt = (x: number, y: number) =>
	({
		x,
		y,
		width: 0,
		height: 0,
		top: y,
		left: x,
		right: x,
		bottom: y
	}) as DOMRect;

/**
 * `reference` anchors the content to a rect no element occupies — a text caret, a
 * selection range — while the trigger keeps opening and closing it.
 */
describe('Popover reference', () => {
	beforeEach(resetCapturedBond);

	it('positions against the trigger when no reference is given', () => {
		render(Probe);

		expect(capturedBond?.virtualElement).toBeUndefined();
		expect(capturedBond?.reference).toBe(capturedBond?.element('trigger'));
	});

	it('positions against the given rect instead of the trigger', () => {
		render(Probe, { rect: rectAt(120, 40) });

		const reference = capturedBond?.reference;

		expect(reference).not.toBe(capturedBond?.element('trigger'));
		expect(reference?.getBoundingClientRect()).toMatchObject({ x: 120, y: 40 });
	});

	it('follows the anchor when the rect changes', async () => {
		const { rerender } = render(Probe, { rect: rectAt(10, 10) });

		await rerender({ rect: rectAt(200, 90) });

		expect(capturedBond?.reference?.getBoundingClientRect()).toMatchObject({ x: 200, y: 90 });
	});
});
