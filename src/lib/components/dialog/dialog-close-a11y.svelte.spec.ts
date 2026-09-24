import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import CallbackFixture from '$ixirjs/ui/test/components/dialog/dialog-callback.test.svelte';

describe('Dialog.Close fallback accessibility', () => {
	it('names the icon-only fallback and hides its icon', () => {
		render(CallbackFixture, { open: true });
		const close = document.querySelector<HTMLElement>('[data-testid="dialog-close"]')!;
		expect(close).toHaveAttribute('aria-label', 'Close');
		expect(close.querySelector('.ixir-icon')).toHaveAttribute('aria-hidden', 'true');
	});
});
