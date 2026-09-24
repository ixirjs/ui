import { describe, it, expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from '@vitest/browser/context';
import ComboboxTest from '$ixirjs/ui/test/components/combobox/combobox.test.svelte';

// Regression: item click must commit a selection. The old combobox-item preventDefaulted the
// click and toggled a never-set controller; it now commits via the combobox bond.
describe('Combobox — item click commits a selection', () => {
	it('keeps the placeholder visible for an empty single-select value', async () => {
		render(ComboboxTest);

		await expect.element(page.getByTestId('placeholder')).toHaveTextContent('Choose a language');
	});

	it('renders a chip after clicking an item (multi-select)', async () => {
		render(ComboboxTest, { multiple: true });

		await expect.element(page.getByTestId('chip')).not.toBeInTheDocument();

		await page.getByRole('option', { name: 'Rust' }).click();

		await expect.element(page.getByTestId('chip')).toHaveTextContent('Rust');
	});

	it('toggles the selection off when the selected item is clicked again', async () => {
		render(ComboboxTest, { multiple: true });
		const rust = page.getByRole('option', { name: 'Rust' });

		await rust.click();
		await expect.element(page.getByTestId('chip')).toHaveTextContent('Rust');

		await rust.click();
		await expect.element(page.getByTestId('chip')).not.toBeInTheDocument();
	});

	it('dismisses a selection when the chip close button is clicked', async () => {
		render(ComboboxTest, { multiple: true });

		await page.getByRole('option', { name: 'Rust' }).click();
		await expect.element(page.getByTestId('chip')).toHaveTextContent('Rust');

		// The chip's built-in close button (the only button on screen) removes the selection.
		await page.getByRole('button').click();
		await expect.element(page.getByTestId('chip')).not.toBeInTheDocument();
	});
});

// Chips follow selection order, not item mount order (both Select and Combobox read `allSelections`).
describe('Combobox — chip order', () => {
	const items = [
		{ value: 'a', label: 'Alpha' },
		{ value: 'b', label: 'Beta' },
		{ value: 'c', label: 'Gamma' }
	];
	const chips = () =>
		page
			.getByTestId('chip')
			.elements()
			.map((el) => el.textContent?.trim());

	it('renders chips in the order the items were selected', async () => {
		render(ComboboxTest, { multiple: true, items });
		for (const name of ['Gamma', 'Alpha', 'Beta']) {
			await page.getByRole('option', { name }).click();
		}
		await expect.element(page.getByTestId('chip').nth(2)).toBeInTheDocument();
		expect(chips()).toEqual(['Gamma', 'Alpha', 'Beta']);
	});

	it('keeps a controlled initial value in array order', async () => {
		render(ComboboxTest, { multiple: true, items, values: ['b', 'a'] });
		await expect.element(page.getByTestId('chip').nth(1)).toBeInTheDocument();
		expect(chips()).toEqual(['Beta', 'Alpha']);
	});
});
