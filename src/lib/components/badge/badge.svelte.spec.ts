import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Badge from './badge.svelte';

const children = createRawSnippet(() => ({ render: () => '<b>New</b>' }));

describe('Badge', () => {
	it('is a span carrying its children', () => {
		const { container } = render(Badge, { children });
		const el = container.querySelector('span')!;
		expect(el.querySelector('b')?.textContent).toBe('New');
	});

	it('lands the preset class and keeps the consumer class', () => {
		const { container } = render(Badge, { class: 'mine' });
		const el = container.querySelector('span')!;
		expect(el.classList.contains('rounded-full')).toBe(true);
		expect(el.classList.contains('mine')).toBe(true);
	});

	it('passes data and aria attributes through', () => {
		const { container } = render(Badge, { 'data-x': '1', 'aria-label': 'status' });
		const el = container.querySelector('span')!;
		expect(el.getAttribute('data-x')).toBe('1');
		expect(el.getAttribute('aria-label')).toBe('status');
	});
});
