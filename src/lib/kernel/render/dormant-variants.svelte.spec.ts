import { render } from 'vitest-browser-svelte';
import { expect, it } from 'vitest';
import Fixture from '$ixirjs/ui/test/components/atom/dormant-variants.test.svelte';

it('shares static attrs despite dormant variantProps and preserves live fallbacks', async () => {
	const app = render(Fixture);
	const component = app.component as unknown as { sharesAttrs(): boolean };
	expect(component.sharesAttrs()).toBe(true);
	await app.rerender({ alternate: true, tone: 'hot' });
	expect(app.container.firstElementChild?.classList).toContain('hot-variant');
	await app.rerender({ alternate: true, tone: 'cold' });
	expect(app.container.firstElementChild?.classList).toContain('cold-variant');
	await app.rerender({
		alternate: false,
		layer: { class: 'live-layer', attrs: { title: 'layer' } }
	});
	expect(app.container.firstElementChild?.classList).toContain('live-layer');
	expect(app.container.firstElementChild?.getAttribute('title')).toBe('layer');
	await app.rerender({ layer: undefined, defaults: { title: 'fallback' } });
	expect(app.container.firstElementChild?.getAttribute('title')).toBe('fallback');
	await app.rerender({
		defaults: undefined,
		variants: {
			variants: { tone: { hot: { class: 'local-hot' } } },
			defaults: { tone: 'hot' }
		}
	});
	expect(app.container.firstElementChild?.classList).toContain('local-hot');
	await app.rerender({ variants: undefined });
	expect(component.sharesAttrs()).toBe(true);
});
