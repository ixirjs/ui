import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from '@vitest/browser/context';
import ScrollableTest from '$ixirjs/ui/test/components/scrollable/scrollable.test.svelte';

async function nextFrame() {
	await new Promise((resolve) => requestAnimationFrame(resolve));
}

async function settleLayout() {
	await nextFrame();
	await nextFrame();
}

describe('Scrollable', () => {
	it('measures the viewport and reflects scroll position through the bond', async () => {
		render(ScrollableTest);
		await settleLayout();

		const viewport = document.querySelector<HTMLElement>('[data-testid="viewport"]');
		expect(viewport).toBeInstanceOf(HTMLElement);
		expect(viewport!.scrollHeight).toBeGreaterThan(viewport!.clientHeight);

		await expect.element(page.getByTestId('bond-can-scroll-y')).toHaveTextContent('true');
		await expect.element(page.getByTestId('track')).toBeInTheDocument();

		viewport!.scrollTop = 160;
		expect(viewport!.scrollTop).toBe(160);
		viewport!.dispatchEvent(new Event('scroll', { bubbles: true }));
		await settleLayout();
		expect(viewport!.scrollTop).toBe(160);

		await expect.element(page.getByTestId('bond-scroll-y')).toHaveTextContent('160');
		await expect.element(page.getByTestId('bound-scroll-y')).toHaveTextContent('160');

		const thumb = document.querySelector<HTMLElement>('[data-testid="thumb"]');
		expect(thumb).toBeInstanceOf(HTMLElement);
		expect(thumb!.style.top).not.toBe('0%');
	});

	it('scrolls from a track press and a thumb drag through the pointer policies', async () => {
		render(ScrollableTest);
		await settleLayout();

		const viewport = document.querySelector<HTMLElement>('[data-testid="viewport"]')!;
		const track = document.querySelector<HTMLElement>('[data-testid="track"]')!;
		const thumb = document.querySelector<HTMLElement>('[data-testid="thumb"]')!;
		const maxScroll = viewport.scrollHeight - viewport.clientHeight;
		expect(maxScroll).toBeGreaterThan(0);

		// Track press: half way down the track jumps to half the scrollable distance.
		const trackRect = track.getBoundingClientRect();
		track.dispatchEvent(
			pointerEvent('pointerdown', {
				clientX: trackRect.left + trackRect.width / 2,
				clientY: trackRect.top + trackRect.height / 2
			})
		);
		await settleLayout();
		expect(viewport.scrollTop).toBeCloseTo(maxScroll / 2, 0);

		// Thumb drag: dragging down the full track height travels the full scroll distance.
		viewport.scrollTop = 0;
		viewport.dispatchEvent(new Event('scroll', { bubbles: true }));
		await settleLayout();

		thumb.dispatchEvent(pointerEvent('pointerdown', { clientX: 0, clientY: 0 }));
		thumb.dispatchEvent(pointerEvent('pointermove', { clientX: 0, clientY: trackRect.height }));
		await settleLayout();
		expect(viewport.scrollTop).toBe(maxScroll);

		// A cancelled drag releases `isScrolling`; without that the scrollbars stay pinned open.
		thumb.dispatchEvent(pointerEvent('pointercancel', { clientX: 0, clientY: trackRect.height }));
		await settleLayout();
		thumb.dispatchEvent(pointerEvent('pointermove', { clientX: 0, clientY: 0 }));
		await settleLayout();
		expect(viewport.scrollTop).toBe(maxScroll);
	});

	it('ends a thumb drag released after the root became disabled', async () => {
		const { rerender } = render(ScrollableTest);
		await settleLayout();
		const thumb = document.querySelector<HTMLElement>('[data-testid="thumb"]')!;

		thumb.dispatchEvent(pointerEvent('pointerdown', { clientX: 0, clientY: 0 }));
		await expect.element(page.getByTestId('bond-is-scrolling')).toHaveTextContent('true');

		await rerender({ disabled: true });
		thumb.dispatchEvent(pointerEvent('pointerup', { clientX: 0, clientY: 10 }));
		await expect.element(page.getByTestId('bond-is-scrolling')).toHaveTextContent('false');
	});

	it('ends a thumb drag moved after the root became disabled', async () => {
		const { rerender } = render(ScrollableTest);
		await settleLayout();
		const thumb = document.querySelector<HTMLElement>('[data-testid="thumb"]')!;

		thumb.dispatchEvent(pointerEvent('pointerdown', { clientX: 0, clientY: 0 }));
		await rerender({ disabled: true });
		thumb.dispatchEvent(pointerEvent('pointermove', { clientX: 0, clientY: 10 }));
		await expect.element(page.getByTestId('bond-is-scrolling')).toHaveTextContent('false');
	});

	it('makes the viewport a keyboard focus stop, and a region only when named', async () => {
		const unnamed = render(ScrollableTest);
		const viewport = page.getByTestId('viewport');
		await expect.element(viewport).toHaveAttribute('tabindex', '0');
		await expect.element(viewport).not.toHaveAttribute('role');
		unnamed.unmount();

		render(ScrollableTest, { label: 'Messages' });
		await expect.element(page.getByRole('region', { name: 'Messages' })).toBeInTheDocument();
	});

	it('is a focus stop only while its content overflows and it is enabled', async () => {
		const fits = render(ScrollableTest, { contentHeight: 50 });
		await settleLayout();
		await expect.element(page.getByTestId('viewport')).not.toHaveAttribute('tabindex');
		fits.unmount();

		const view = render(ScrollableTest);
		await expect.element(page.getByTestId('viewport')).toHaveAttribute('tabindex', '0');
		await view.rerender({ disabled: true });
		await expect.element(page.getByTestId('viewport')).not.toHaveAttribute('tabindex');
	});

	it('applies per-instance preset layers to each part', async () => {
		render(ScrollableTest, {
			presets: {
				root: { class: 'layer-root' },
				container: { class: 'layer-container' },
				track: { class: 'layer-track' },
				thumb: { class: 'layer-thumb' }
			}
		});
		await settleLayout();
		await expect.element(page.getByTestId('root')).toHaveClass(/layer-root/);
		await expect.element(page.getByTestId('viewport')).toHaveClass(/layer-container/);
		await expect.element(page.getByTestId('track')).toHaveClass(/layer-track/);
		await expect.element(page.getByTestId('thumb')).toHaveClass(/layer-thumb/);
	});
});

function pointerEvent(type: string, init: { clientX: number; clientY: number }): PointerEvent {
	return new PointerEvent(type, {
		bubbles: true,
		cancelable: true,
		pointerId: 1,
		isPrimary: true,
		button: 0,
		...init
	});
}
