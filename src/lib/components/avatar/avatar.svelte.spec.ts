import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import Avatar from './avatar.svelte';

// 1×1 transparent PNG — loads; `broken` never does.
const valid =
	'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
const broken = 'data:image/png;base64,broken';

describe('Avatar', () => {
	it('clears the error state when a new src arrives', async () => {
		const { container, rerender } = render(Avatar, { src: broken, alt: 'Ada Lovelace' });
		const root = () => container.querySelector('[data-type="avatar"]')!;

		await expect.poll(() => root().getAttribute('data-error')).toBe('true');
		await rerender({ src: valid, alt: 'Ada Lovelace' });
		await expect.poll(() => root().getAttribute('data-error')).toBe('false');
	});

	it('names the root as an image only when alt is provided', async () => {
		const named = render(Avatar, { src: valid, alt: 'Ada Lovelace' });
		const root = named.container.querySelector('[data-type="avatar"]')!;
		expect(root.getAttribute('role')).toBe('img');
		expect(root.getAttribute('aria-label')).toBe('Ada Lovelace');

		const bare = render(Avatar, { src: valid });
		const bareRoot = bare.container.querySelector('[data-type="avatar"]')!;
		expect(bareRoot.hasAttribute('role')).toBe(false);
		expect(bareRoot.hasAttribute('aria-label')).toBe(false);
	});
});
