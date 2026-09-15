import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Fixture from '$ixirjs/ui/test/components/dialog/dialog-preset-motion.test.svelte';

// Dialog.Content hands PortalHost its preset key as a prop and its built-in `animate` as `defaults`.
// Motion resolves per phase: preset < consumer; `defaults` applies only when neither supplies any.
describe('Dialog.Content motion priority', () => {
	it('lets the preset replace the built-in animate', async () => {
		const animate = vi.fn();
		const { unmount } = render(Fixture, { preset: { animate } });
		await expect.poll(() => animate.mock.calls.length).toBeGreaterThan(0);
		unmount();
	});

	it('lets consumer motion beat the preset', async () => {
		const animate = vi.fn();
		const consumer = vi.fn();
		const { unmount } = render(Fixture, { preset: { animate }, consumer: { animate: consumer } });
		await expect.poll(() => consumer.mock.calls.length).toBeGreaterThan(0);
		expect(animate).not.toHaveBeenCalled();
		unmount();
	});

	it('merges per phase: a consumer `initial` keeps the preset `animate`', async () => {
		const animate = vi.fn();
		const initial = vi.fn();
		const { unmount } = render(Fixture, { preset: { animate }, consumer: { initial } });
		await expect.poll(() => initial.mock.calls.length).toBeGreaterThan(0);
		await expect.poll(() => animate.mock.calls.length).toBeGreaterThan(0);
		unmount();
	});
});
