import { page } from '@vitest/browser/context';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import Shortcut from './shortcut.svelte';

describe('Shortcut', () => {
	it('renders repeated keys and names the combination', async () => {
		const { container } = render(Shortcut, { keys: ['G', 'G'] });
		expect(container.querySelectorAll('kbd')).toHaveLength(2);
		await expect.element(page.getByRole('img', { name: 'G + G' })).toBeInTheDocument();
	});
});
