import { page } from '@vitest/browser/context';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import ListPresetsTest from '$ixirjs/ui/test/components/list/list-presets.test.svelte';

describe('List presets', () => {
	it('layers each slot onto its part', async () => {
		render(ListPresetsTest, {
			presets: {
				root: { class: 'layer-root' },
				group: { class: 'layer-group' },
				title: { class: 'layer-title' },
				item: { class: 'layer-item' }
			}
		});
		await expect.element(page.getByTestId('root')).toHaveClass(/layer-root/);
		await expect.element(page.getByTestId('group')).toHaveClass(/layer-group/);
		await expect.element(page.getByTestId('title')).toHaveClass(/layer-title/);
		await expect.element(page.getByTestId('item')).toHaveClass(/layer-item/);
		await expect.element(page.getByTestId('orphan')).not.toHaveClass(/layer-item/);
	});

	it('renders unchanged without presets, and an item outside a list still renders', async () => {
		render(ListPresetsTest);
		await expect.element(page.getByTestId('item')).toHaveTextContent('Item');
		await expect.element(page.getByTestId('orphan')).toHaveTextContent('Outside any list');
	});
});
