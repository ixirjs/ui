import { flushSync, tick } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Fixture from '$ixirjs/ui/test/components/sidebar/sidebar-a11y.test.svelte';

const toggle = () => document.querySelector<HTMLElement>('[data-testid="sidebar-toggle"]')!;
const content = () => document.querySelector<HTMLElement>('[data-testid="sidebar-content"]')!;

describe('Sidebar ARIA', () => {
	it('puts the expanded state on the toggle, not the panel', async () => {
		render(Fixture);
		await tick();

		expect(toggle()).toHaveAttribute('aria-expanded', 'false');
		expect(toggle()).toHaveAttribute('aria-controls', content().id);
		expect(content().hasAttribute('aria-expanded')).toBe(false);
		expect(content().hasAttribute('aria-disabled')).toBe(false);

		toggle().click();
		flushSync();
		expect(toggle()).toHaveAttribute('aria-expanded', 'true');
	});

	it('makes a zero-width closed panel inert, and an open one reachable', async () => {
		render(Fixture);
		await tick();
		expect(content().inert).toBe(true);

		toggle().click();
		flushSync();
		expect(content().inert).toBe(false);
	});

	it('decides inert by the measured collapsed size, whatever motion drove it', async () => {
		const settled = () => new Promise((resolve) => setTimeout(resolve, 200));
		const zero = render(Fixture, { collapse: 'zero', open: true });
		await settled();
		expect(content().inert).toBe(false);
		toggle().click();
		await settled();
		expect(content().inert).toBe(true);
		toggle().click();
		flushSync();
		expect(content().inert).toBe(false);
		zero.unmount();

		render(Fixture, { collapse: 'rail' });
		await settled();
		expect(content().getBoundingClientRect().width).toBe(48);
		expect(content().inert).toBe(false);
	});
});
