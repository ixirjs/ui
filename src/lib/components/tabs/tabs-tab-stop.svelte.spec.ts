import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import Probe from '$ixirjs/ui/test/components/tabs/tabs-tab-stop.test.svelte';

const tabsOf = (container: HTMLElement) => [
	...container.querySelectorAll<HTMLElement>('[role="tab"]')
];
const key = async (key: string) => {
	document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
	await tick();
};

describe('Tabs tab stop', () => {
	it('gives the first enabled tab the stop while nothing is selected', () => {
		const { container, unmount } = render(Probe);
		const [zero, one, two] = tabsOf(container) as [HTMLElement, HTMLElement, HTMLElement];
		expect(one.getAttribute('aria-selected')).toBe('false');
		expect(zero.tabIndex).toBe(-1);
		expect(one.tabIndex).toBe(0);
		expect(two.tabIndex).toBe(-1);
		unmount();
	});

	it('keeps the stop on the selected tab', () => {
		const { container, unmount } = render(Probe, { value: 'two' });
		const [, one, two] = tabsOf(container) as [HTMLElement, HTMLElement, HTMLElement];
		expect(one.tabIndex).toBe(-1);
		expect(two.tabIndex).toBe(0);
		unmount();
	});
});

describe('Tabs arrow keys under rtl', () => {
	it('swaps ArrowLeft and ArrowRight', async () => {
		const { container, unmount } = render(Probe, { value: 'one', dir: 'rtl' });
		const [, one, two] = tabsOf(container) as [HTMLElement, HTMLElement, HTMLElement];
		one.focus();

		await key('ArrowLeft');
		expect(document.activeElement).toBe(two);
		expect(two.getAttribute('aria-selected')).toBe('true');

		await key('ArrowRight');
		expect(document.activeElement).toBe(one);
		unmount();
	});
});
