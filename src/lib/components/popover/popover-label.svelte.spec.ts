import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from '@vitest/browser/context';
import { tick } from 'svelte';
import LabelProbe from '$ixirjs/ui/test/components/popover/popover-label-probe.test.svelte';

describe('Popover label dismissal', () => {
	it('does not close and reopen when an associated label is clicked', async () => {
		const changes: boolean[] = [];
		const { unmount } = render(LabelProbe, { onopenchange: (next: boolean) => changes.push(next) });
		const label = document.querySelector('label')!;
		const trigger = document.querySelector<HTMLButtonElement>('#popover-trigger')!;

		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		expect((label as HTMLLabelElement).control).toBe(trigger);
		let clicks = 0;
		trigger.addEventListener('click', () => clicks++);
		await page.getByText('Choose an option', { exact: true }).click();
		await tick();
		expect(clicks).toBe(1);
		expect(changes).toEqual([false]);
		expect(trigger).toHaveAttribute('aria-expanded', 'false');

		unmount();
	});
});
