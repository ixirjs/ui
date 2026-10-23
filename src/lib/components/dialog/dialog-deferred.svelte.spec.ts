import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Fixture from '$ixirjs/ui/test/components/overlay/deferred-content.test.svelte';

const inside = () => document.querySelector('[data-testid="dialog-inside"]');

describe('Dialog.Content', () => {
	it("builds a closed dialog's content on its first open, then keeps it", async () => {
		const screen = render(Fixture);
		expect(inside()).toBeNull();

		await screen.rerender({ dialog: true });
		await expect.poll(inside).not.toBeNull();

		await screen.rerender({ dialog: false });
		expect(inside()).not.toBeNull();
		screen.unmount();
	});

	it("builds an eager dialog's content at mount, while closed", async () => {
		const screen = render(Fixture, { eager: true });
		await expect.poll(inside).not.toBeNull();
		screen.unmount();
	});

	it('keeps the id it announced at mount when the id changes before the first open', async () => {
		const screen = render(Fixture, { dialogId: 'first' });
		await screen.rerender({ dialogId: 'second' });
		await screen.rerender({ dialog: true });
		await expect.poll(inside).not.toBeNull();
		expect(document.getElementById('first')?.contains(inside())).toBe(true);
		screen.unmount();
	});
});
