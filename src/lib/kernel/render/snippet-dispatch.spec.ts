import { render } from 'svelte/server';
import { expect, it } from 'vitest';
import Fixture from '$ixirjs/ui/test/components/atom/snippet-dispatch.test.svelte';

it('preserves snippet SSR elements while removing adapter anchors', () => {
	const direct = render(Fixture).body;
	const adapter = render(Fixture, { props: { legacy: true } }).body;
	const elements = (html: string) => html.replace(/<!--.*?-->/gs, '');
	const anchors = (html: string) => (html.match(/<!--/g) ?? []).length;
	expect(elements(direct)).toBe(elements(adapter));
	expect(anchors(adapter) - anchors(direct)).toBe(1);
});
