import { describe, expect, it } from 'vitest';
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
});
