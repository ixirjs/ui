import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import CardTitle from '$ixirjs/ui/components/card/card-title.svelte';
import TabsProbe from '$ixirjs/ui/test/components/tabs/tabs-preset-layer-probe.test.svelte';

// `presetLayer` is a Kernel prop (`render/kernel-props.ts`), so it never reaches the DOM — and
// `Kernel.element` applies it itself, after the part's own family layer.
describe('consumer presetLayer', () => {
	it('applies on a part that declares no layer of its own', () => {
		const { unmount } = render(CardTitle, {
			presetLayer: { class: 'x', attrs: { 'data-layer': 'consumer' } }
		});
		const title = document.querySelector('.card-title') as HTMLElement;
		expect(title.classList).toContain('x');
		expect(title.dataset.layer).toBe('consumer');
		expect(title.hasAttribute('presetLayer')).toBe(false);
		unmount();
	});

	it('resolves a function layer with the part state', () => {
		const { unmount } = render(CardTitle, {
			presetLayer: () => ({ class: 'from-fn' })
		});
		expect(document.querySelector('.card-title')?.classList).toContain('from-fn');
		unmount();
	});

	it('merges over the family layer: both classes, consumer wins conflicts', () => {
		const { unmount } = render(TabsProbe, {
			headerLayer: { class: 'consumer-header p-4', attrs: { 'data-who': 'consumer' } }
		});
		const header = document.querySelector('[data-testid="header"]') as HTMLElement;
		expect(header.classList).toContain('family-header');
		expect(header.classList).toContain('consumer-header');
		expect(header.classList).toContain('p-4');
		expect(header.classList).not.toContain('p-1');
		expect(header.dataset.family).toBe('header');
		expect(header.dataset.who).toBe('consumer');
		unmount();
	});

	it('keeps the family layer alone when the consumer passes none', () => {
		const { unmount } = render(TabsProbe, {});
		const header = document.querySelector('[data-testid="header"]') as HTMLElement;
		expect(header.classList).toContain('family-header');
		expect(header.dataset.who).toBe('family');
		unmount();
	});

	it('Tabs.Body merges its family slot with the consumer layer instead of replacing it', () => {
		const { unmount } = render(TabsProbe, {
			bodyLayer: { class: 'consumer-body p-4', attrs: { 'data-who': 'consumer' } }
		});
		const body = document.querySelector('[data-testid="body"]') as HTMLElement;
		expect(body.classList).toContain('family-body');
		expect(body.classList).toContain('consumer-body');
		expect(body.classList).not.toContain('p-1');
		expect(body.dataset.family).toBe('body');
		expect(body.dataset.who).toBe('consumer');
		unmount();
	});
});
