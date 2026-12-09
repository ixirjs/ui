import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Lazy from './lazy.svelte';
import Badge from '../badge/badge.svelte';

const loading = createRawSnippet(() => ({ render: () => '<p role="status">loading</p>' }));
const error = createRawSnippet((e: () => unknown) => ({
	render: () => `<p role="alert">${String(e())}</p>`
}));

describe('Lazy', () => {
	it('shows loading, then the resolved component with forwarded props', async () => {
		let resolve!: (c: typeof Badge) => void;
		const promise = new Promise<typeof Badge>((r) => (resolve = r));
		const { container } = render(Lazy, { promise, loading, 'data-x': '1' } as never);
		expect(container.querySelector('[role=status]')).not.toBeNull();
		resolve(Badge);
		await expect.poll(() => container.querySelector('span[data-x="1"]')).not.toBeNull();
		expect(container.querySelector('[role=status]')).toBeNull();
	});

	it('renders the error snippet with the rejection reason', async () => {
		const promise = Promise.reject('boom');
		const { container } = render(Lazy, { promise, error } as never);
		await expect.poll(() => container.querySelector('[role=alert]')?.textContent).toBe('boom');
	});

	it('renders nothing visible when no snippets are given', async () => {
		const promise = new Promise<typeof Badge>(() => {});
		const { container } = render(Lazy, { promise } as never);
		expect(container.querySelector('span')).toBeNull();
	});
});
