import { flushSync } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Fixture from '$ixirjs/ui/test/vite-plugin/fuse-static.test.svelte';

// An uncontrolled root (`{open}`, no `bind:`) owns its open state: under `IXIR_FUSE=1` this is the
// fused root's writable derived, unfused the shipped `$bindable`. Both must close, report, and
// follow the caller's next value.
const alertEl = () => document.querySelector<HTMLElement>('[data-testid="alert"]');

describe('Alert, uncontrolled', () => {
	it('closes from its close button, reports it, and names its parts', () => {
		const onopenchange = vi.fn();
		render(Fixture, { onopenchange });
		flushSync();
		const alert = alertEl()!;
		expect(alert.getAttribute('aria-labelledby')).toMatch(/alert-title/);
		expect(alert.getAttribute('aria-describedby')).toMatch(/alert-description/);
		alert.querySelector('button')!.click();
		flushSync();
		expect(onopenchange).toHaveBeenCalledWith(
			false,
			expect.objectContaining({ reason: 'close-button' })
		);
		expect(alertEl()).toBeNull();
	});

	it("follows the caller's value", async () => {
		const view = render(Fixture, { open: false });
		expect(alertEl()).toBeNull();
		await view.rerender({ open: true });
		expect(alertEl()).not.toBeNull();
	});
});
