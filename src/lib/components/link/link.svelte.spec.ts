import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Link from './link.svelte';

const children = createRawSnippet(() => ({ render: () => '<i>Docs</i>' }));

describe('Link', () => {
	it('is an anchor passing href and target through', () => {
		const { container } = render(Link, { props: { href: '/docs', target: '_blank', children } });
		const el = container.querySelector('a')!;
		expect(el.getAttribute('href')).toBe('/docs');
		expect(el.getAttribute('target')).toBe('_blank');
		expect(el.querySelector('i')?.textContent).toBe('Docs');
	});

	it('lands the preset class and keeps the consumer class', () => {
		const { container } = render(Link, { href: '/', class: 'mine' });
		const el = container.querySelector('a')!;
		expect(el.classList.contains('underline')).toBe(true);
		expect(el.classList.contains('mine')).toBe(true);
	});

	it('retags through `as`', () => {
		const { container } = render(Link, { as: 'button', 'aria-label': 'go' });
		expect(container.querySelector('a')).toBeNull();
		expect(container.querySelector('button')!.getAttribute('aria-label')).toBe('go');
	});
});
