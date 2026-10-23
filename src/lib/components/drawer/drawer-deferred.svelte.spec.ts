import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Fixture from '$ixirjs/ui/test/components/overlay/deferred-content.test.svelte';

const inside = () => document.querySelector('[data-testid="drawer-inside"]');

describe('Drawer.Content', () => {
	it("builds a closed drawer's content on its first open, then keeps it", async () => {
		const screen = render(Fixture);
		expect(inside()).toBeNull();

		await screen.rerender({ drawer: true });
		await expect.poll(inside).not.toBeNull();

		await screen.rerender({ drawer: false });
		expect(inside()).not.toBeNull();
		screen.unmount();
	});

	it("builds an eager drawer's content at mount, while closed", async () => {
		const screen = render(Fixture, { eager: true });
		await expect.poll(inside).not.toBeNull();
		screen.unmount();
	});

	it('animates the first close of content built on its first open', async () => {
		const screen = render(Fixture);
		await screen.rerender({ drawer: true });
		await expect.poll(inside).not.toBeNull();
		const panel = inside()!.closest('[role="document"]') as HTMLElement;
		const spy = vi.spyOn(panel, 'animate');

		await screen.rerender({ drawer: false });
		await expect.poll(() => spy.mock.calls.length).toBeGreaterThan(0);
		screen.unmount();
	});
});
