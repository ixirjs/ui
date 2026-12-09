import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import Probe from '$ixirjs/ui/test/kernel/lane/late-layer-probe.test.svelte';

// A declared `layer` that yields nothing keeps the part on the static lane, but the thunk is read
// inside the memo: a family slot filled after mount must still re-route the part and apply.
describe('declared layer on the static lane', () => {
	it('applies a family slot set after mount, and drops it when unset', async () => {
		const screen = render(Probe, {});
		const body = screen.container.querySelector('[data-testid="body"]') as HTMLElement;
		expect(body.classList).not.toContain('late-layer');

		await screen.rerender({ presets: { body: { class: 'late-layer', attrs: { 'data-l': 'x' } } } });
		await tick();
		expect(body.classList).toContain('late-layer');
		expect(body.dataset.l).toBe('x');

		await screen.rerender({ presets: undefined });
		await tick();
		expect(body.classList).not.toContain('late-layer');
		expect(body.dataset.l).toBeUndefined();
	});

	// Whether a part animates is fixed at init, so motion a slot gains later is dropped: say so.
	it('warns when a slot set after mount carries motion the part can no longer honour', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		try {
			const screen = render(Probe, {});
			await screen.rerender({
				presets: { body: { motion: { enter: () => ({ duration: 1 }) } } } as never
			});
			await tick();
			expect(
				warn.mock.calls.some(([m]) => String(m).includes('received layer motion after init'))
			).toBe(true);
		} finally {
			warn.mockRestore();
		}
	});
});
