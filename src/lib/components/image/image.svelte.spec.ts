import { page } from '@vitest/browser/context';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import ImageTest from '$ixirjs/ui/test/components/image/image.test.svelte';
import Image from './image.svelte';

describe('Image', () => {
	it('reveals fallback children after the image fails', async () => {
		render(ImageTest);
		const image = document.querySelector('img[alt="Example image"]');

		expect(image).not.toBeNull();
		expect(page.getByText('Fallback content').query()).toBeNull();

		image?.dispatchEvent(new Event('error'));

		await expect.element(page.getByTestId('image')).toHaveClass(/bg-foreground\/5/);
		await expect.element(page.getByText('Fallback content')).toBeInTheDocument();
	});

	it('retries a new src after a failure, and decodes asynchronously', async () => {
		const gif = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
		const { rerender } = render(Image, { src: gif, alt: 'a', 'data-testid': 'image' });
		const image = document.querySelector('img[alt="a"]')!;
		expect(image.getAttribute('decoding')).toBe('async');

		image.dispatchEvent(new Event('error'));
		await expect.element(page.getByTestId('image')).toHaveClass(/bg-foreground\/5/);

		await rerender({ src: `${gif}#next` });
		await expect.element(page.getByTestId('image')).not.toHaveClass(/bg-foreground\/5/);
	});
});
