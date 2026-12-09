import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import Probe from '$ixirjs/ui/test/components/collapsible/indicator-rotation.test.svelte';

// The built-in rotation is an attachment, so each toggle must stop the run it supersedes, and a
// preset layer's `animate` (or a raw consumer `motion={null}`) replaces it rather than running twice.
describe('Collapsible indicator rotation', () => {
	const parts = (container: HTMLElement) => ({
		header: container.querySelector<HTMLElement>('[aria-expanded]')!,
		indicator: container.querySelector<HTMLElement>('[id^="collapsible-indicator"]')!
	});

	async function toggleThrice(header: HTMLElement) {
		for (let i = 0; i < 3; i++) {
			header.click();
			await tick();
		}
	}

	it('rotates without stacking animations across toggles', async () => {
		const { container } = render(Probe);
		const { header, indicator } = parts(container);
		await toggleThrice(header);
		expect(indicator.getAnimations()).toHaveLength(1);
	});

	it('steps aside for a consumer `motion={null}`', async () => {
		const { container } = render(Probe, { motion: null });
		const { header, indicator } = parts(container);
		await toggleThrice(header);
		expect(indicator.getAnimations()).toHaveLength(0);
	});

	it('steps aside for a preset layer `animate`', async () => {
		let calls = 0;
		const { container } = render(Probe, { indicator: { motion: { animate: () => void calls++ } } });
		const { header, indicator } = parts(container);
		await toggleThrice(header);
		expect(calls).toBeGreaterThan(0);
		expect(indicator.getAnimations()).toHaveLength(0);
	});
});
