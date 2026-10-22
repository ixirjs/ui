import { render } from 'vitest-browser-svelte';
import { expect, it } from 'vitest';
import Fixture from '$ixirjs/ui/test/components/atom/list-leaf.test.svelte';

it('keeps the literal list node on updates and preserves init-time tag selection', async () => {
	const app = render(Fixture);
	const item = app.container.querySelector('li');
	expect(item?.textContent).toBe('content');
	await app.rerender({ title: 'after' });
	expect(app.container.querySelector('li')).toBe(item);
	expect(item?.title).toBe('after');
	await app.rerender({ as: 'article' });
	// Kernel already fixes native tags at init, including on the generic dynamic-element leaf.
	expect(app.container.querySelector('li')).toBe(item);
	const arbitrary = render(Fixture, { as: 'article' });
	expect(arbitrary.container.querySelector('article')?.textContent).toBe('content');
});
