import { tick } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Probe from '$ixirjs/ui/test/components/popover/popover-explicit-portal-probe.test.svelte';
import FlipProbe from '$ixirjs/ui/test/components/popover/popover-portal-flip-probe.test.svelte';

describe('Popover explicit portal', () => {
	it('ports the overlay into the explicit sink and clips against that same sink', async () => {
		const { unmount } = render(Probe);
		await tick();
		await Promise.resolve();
		await tick();

		const sink = document.querySelector<HTMLElement>('.explicit-portal-sink');
		const overlay = sink?.querySelector<HTMLElement>(
			'.pointer-events-none[data-portal="explicit"]'
		);
		expect(overlay).not.toBeNull();
		expect(overlay?.parentElement).toBe(sink);

		// The trigger is outside the 1px explicit sink. hide() must use that resolved sink,
		// rather than the ambient portal/viewport, and mark the reference as hidden.
		expect(overlay?.style.opacity).toBe('0');

		unmount();
	});

	it.each([false, true])(
		'keeps surface and clipping in agreement on a target flip (legacy: %s)',
		async (legacy) => {
			const { component, unmount } = render(FlipProbe, { legacy });
			await tick();
			await Promise.resolve();
			await tick();

			const firstSink = document.querySelector<HTMLElement>('.first-sink');
			let overlay = firstSink?.querySelector<HTMLElement>(
				'.pointer-events-none[data-portal="first"]'
			);
			expect(overlay).not.toBeNull();
			expect(overlay?.parentElement).toBe(firstSink);
			await expect.poll(() => overlay?.style.opacity).toBe('0');

			(component as unknown as { flip(id: string): void }).flip('second');
			await tick();
			await Promise.resolve();
			await tick();

			// The surface element and the data-portal marker both followed the flip: the single
			// owner-side resolution stays in lockstep.
			const secondSink = document.querySelector<HTMLElement>('.second-sink');
			overlay = secondSink?.querySelector<HTMLElement>(
				'.pointer-events-none[data-portal="second"]'
			);
			expect(overlay).not.toBeNull();
			expect(overlay?.parentElement).toBe(secondSink);
			await expect.poll(() => overlay?.style.opacity).not.toBe('0');

			unmount();
		}
	);
});
