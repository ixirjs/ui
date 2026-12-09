import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Icon from './icon.svelte';

const Glyph = (anchor: Comment) => {
	const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
	svg.setAttribute('data-glyph', '');
	anchor.before(svg);
};
const children = createRawSnippet(() => ({ render: () => '<svg data-child></svg>' }));

describe('Icon', () => {
	it('is a div with the icon class and consumer class', () => {
		const { container } = render(Icon, { class: 'mine' });
		const el = container.querySelector('div')!;
		expect(el.classList.contains('ixir-icon')).toBe(true);
		expect(el.classList.contains('mine')).toBe(true);
	});

	it('renders the `src` component inside', () => {
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const { container } = render(Icon, { src: Glyph as any });
		expect(container.querySelector('div.ixir-icon [data-glyph]')).not.toBeNull();
	});

	it('renders children when there is no `src`', () => {
		const { container } = render(Icon, { children });
		expect(container.querySelector('div.ixir-icon [data-child]')).not.toBeNull();
	});

	it('passes aria attributes through and retags via `as`', () => {
		const { container } = render(Icon, { as: 'span', 'aria-hidden': 'true', 'aria-label': 'x' });
		const el = container.querySelector('span.ixir-icon')!;
		expect(el.getAttribute('aria-hidden')).toBe('true');
		expect(el.getAttribute('aria-label')).toBe('x');
	});
});
