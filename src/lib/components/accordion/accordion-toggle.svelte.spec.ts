import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import Probe from '$ixirjs/ui/test/components/accordion/accordion-keyboard.test.svelte';

// APG accordion: the header is a button and toggles on its click — never on pointerdown, so a
// right-click or a touch that starts a scroll leaves the panel alone.
describe('Accordion header toggle', () => {
	const header = (container: HTMLElement) =>
		container.querySelector<HTMLElement>('button[aria-expanded]')!;

	it('toggles on click, not on pointerdown', async () => {
		const { container, unmount } = render(Probe);
		const one = header(container);
		expect(one).toHaveAttribute('aria-expanded', 'false');

		one.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 2 }));
		one.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
		await tick();
		expect(one).toHaveAttribute('aria-expanded', 'false');

		one.click();
		await tick();
		expect(one).toHaveAttribute('aria-expanded', 'true');

		one.click();
		await tick();
		expect(one).toHaveAttribute('aria-expanded', 'false');
		unmount();
	});

	it('carries no aria-selected (not a valid state on a button)', () => {
		const { container, unmount } = render(Probe);
		for (const button of container.querySelectorAll('button[aria-expanded]'))
			expect(button).not.toHaveAttribute('aria-selected');
		unmount();
	});
});
