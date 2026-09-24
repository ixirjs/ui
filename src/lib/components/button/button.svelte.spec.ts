import { page } from '@vitest/browser/context';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import ButtonTest from '$ixirjs/ui/test/components/button/button.test.svelte';
import Button from './button.svelte';

describe('Button', () => {
	it('keeps the semantic type and consumer presentation props ahead of preset attrs', async () => {
		render(ButtonTest);

		const defaultButton = page.getByTestId('default');
		await expect.element(defaultButton).toHaveAttribute('type', 'button');
		await expect.element(defaultButton).toHaveAttribute('data-layer', 'consumer');
		await expect.element(defaultButton).toHaveClass(/preset-button/);
		await expect.element(defaultButton).toHaveClass(/consumer-button/);

		await expect.element(page.getByTestId('reset')).toHaveAttribute('type', 'reset');
	});

	it('defaults type="button" only on a <button>', async () => {
		const { container } = render(Button, { as: 'a', href: '#target' });
		const anchor = container.querySelector('a')!;
		expect(anchor).not.toBeNull();
		expect(anchor.hasAttribute('type')).toBe(false);

		const plain = render(Button, {});
		expect(plain.container.querySelector('button')!.getAttribute('type')).toBe('button');
	});
});
