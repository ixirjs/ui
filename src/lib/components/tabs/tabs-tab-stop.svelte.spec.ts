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
		const { container } = render(Probe);
		const [zero, one, two] = tabsOf(container) as [HTMLElement, HTMLElement, HTMLElement];
		expect(one.getAttribute('aria-selected')).toBe('false');
		expect(zero.tabIndex).toBe(-1);
		expect(one.tabIndex).toBe(0);
		expect(two.tabIndex).toBe(-1);
	});

	it('keeps the stop on the selected tab', () => {
		const { container } = render(Probe, { value: 'two' });
		const [, one, two] = tabsOf(container) as [HTMLElement, HTMLElement, HTMLElement];
		expect(one.tabIndex).toBe(-1);
		expect(two.tabIndex).toBe(0);
	});
});

describe('Tabs tab stop follows disabled', () => {
	it('moves off a first tab that becomes disabled, and back when re-enabled', async () => {
		const { container, rerender } = render(Probe, { zeroDisabled: false });
		const [zero, one] = tabsOf(container) as [HTMLElement, HTMLElement];
		await tick();
		expect(zero.tabIndex).toBe(0);
		expect(one.tabIndex).toBe(-1);

		await rerender({ zeroDisabled: true });
		await tick();
		expect(zero.tabIndex).toBe(-1);
		expect(one.tabIndex).toBe(0);

		await rerender({ zeroDisabled: false });
		await tick();
		expect(zero.tabIndex).toBe(0);
		expect(one.tabIndex).toBe(-1);
	});
});

describe('Tabs arrow keys under rtl', () => {
	it('swaps ArrowLeft and ArrowRight', async () => {
		const { container } = render(Probe, { value: 'one', dir: 'rtl' });
		const [, one, two] = tabsOf(container) as [HTMLElement, HTMLElement, HTMLElement];
		one.focus();

		await key('ArrowLeft');
		expect(document.activeElement).toBe(two);
		expect(two.getAttribute('aria-selected')).toBe('true');

		await key('ArrowRight');
		expect(document.activeElement).toBe(one);
	});
});
