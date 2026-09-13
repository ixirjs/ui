import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from '@vitest/browser/context';
import { tick } from 'svelte';
import FocusProbe from '$ixirjs/ui/test/components/popover/popover-focus-probe.test.svelte';

describe('Popover focus restore on outside press', () => {
	it('leaves focus on a focusable element the user pressed', async () => {
		const { unmount } = render(FocusProbe);
		const trigger = document.querySelector<HTMLButtonElement>('#popover-trigger')!;
		const input = document.querySelector<HTMLInputElement>('#outside-input')!;

		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		await page.elementLocator(input).click();
		await tick();
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
		expect(document.activeElement).toBe(input);

		unmount();
	});
});
