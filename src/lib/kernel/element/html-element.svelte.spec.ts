import { describe, expect, it } from 'vitest';
import { page } from '@vitest/browser/context';
import { render } from 'vitest-browser-svelte';
import HtmlElementLive from '$ixirjs/ui/test/kernel/element/html-element-live.test.svelte';

describe('HtmlElement mounted directly', () => {
	it('resolves preset, consumer class and the default border through the Kernel', async () => {
		render(HtmlElementLive);
		const live = page.getByTestId('live');
		await expect.element(live).toHaveClass(/from-button/);
		await expect.element(live).toHaveClass(/one/);
		await expect.element(live).toHaveClass(/border-border/);
		expect(live.element().tagName).toBe('DIV');
	});

	it('follows a changing `as`, `preset` and `class` after mount', async () => {
		render(HtmlElementLive);
		await page.getByTestId('flip-preset').click();
		await expect.element(page.getByTestId('live')).toHaveClass(/from-badge/);
		await page.getByTestId('flip-class').click();
		await expect.element(page.getByTestId('live')).toHaveClass(/two/);
		await page.getByTestId('flip-as').click();
		await expect.poll(() => page.getByTestId('live').element().tagName).toBe('SECTION');
		const live = page.getByTestId('live');
		await expect.element(live).toHaveClass(/from-badge/);
		await expect.element(live).toHaveClass(/two/);
		await expect.element(live).not.toHaveClass(/from-button/);
	});

	it('SvgElement follows a changing `as` after mount', async () => {
		render(HtmlElementLive);
		expect(page.getByTestId('svg-live').element().tagName).toBe('g');
		await page.getByTestId('flip-svg-as').click();
		await expect.poll(() => page.getByTestId('svg-live').element().tagName).toBe('circle');
	});
});
