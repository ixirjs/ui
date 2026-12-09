import { flushSync, tick } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from '@vitest/browser/context';
import Fixture from '$ixirjs/ui/test/components/alert/alert-close.test.svelte';

const alertEl = () => document.querySelector<HTMLElement>('[data-testid="alert"]');
const closeEl = () => document.querySelector<HTMLElement>('[data-testid="alert-close"]')!;

describe('Alert open state', () => {
	it('closes from the close button, reports it, and renders nothing', () => {
		const onopenchange = vi.fn();
		render(Fixture, { onopenchange });
		const event = new MouseEvent('click', { bubbles: true, cancelable: true });

		closeEl().dispatchEvent(event);
		flushSync();

		expect(onopenchange).toHaveBeenCalledWith(
			false,
			expect.objectContaining({ event, reason: 'close-button' })
		);
		expect(alertEl()).toBeNull();
	});

	it('keeps a disabled alert open', () => {
		const onopenchange = vi.fn();
		render(Fixture, { disabled: true, onopenchange });
		closeEl().dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
		flushSync();
		expect(onopenchange).not.toHaveBeenCalled();
		expect(alertEl()).not.toBeNull();
	});

	// Real key events are cancelable: the part prevents the keydown, which must neither stop its own
	// close nor let the native click close a second time.
	it('closes once from Enter and from Space', async () => {
		for (const key of ['{Enter}', ' ']) {
			const onopenchange = vi.fn();
			const view = render(Fixture, { onopenchange });
			closeEl().focus();
			await userEvent.keyboard(key);
			flushSync();
			expect(onopenchange).toHaveBeenCalledTimes(1);
			expect(onopenchange.mock.calls[0]![1].event).toBeInstanceOf(KeyboardEvent);
			expect(alertEl()).toBeNull();
			view.unmount();
		}
	});

	it('renders nothing when mounted closed', () => {
		render(Fixture, { open: false });
		expect(alertEl()).toBeNull();
	});
});

describe('Alert ARIA', () => {
	it('names and describes itself from the parts that rendered', () => {
		render(Fixture);
		flushSync();
		const root = alertEl()!;
		const title = root.querySelector('h4')!;
		const description = root.querySelector('p')!;
		expect(root).toHaveAttribute('role', 'alert');
		expect(root).toHaveAttribute('aria-labelledby', title.id);
		expect(root).toHaveAttribute('aria-describedby', description.id);
	});

	it('lets a consumer role win over the default', () => {
		render(Fixture, { role: 'status' });
		expect(alertEl()).toHaveAttribute('role', 'status');
	});

	it('names the close button from labels, English by default', () => {
		render(Fixture);
		expect(closeEl()).toHaveAttribute('aria-label', 'Dismiss alert');
		document.body.innerHTML = '';
		render(Fixture, { labels: { close: 'Schließen' } });
		expect(closeEl()).toHaveAttribute('aria-label', 'Schließen');
	});
});

describe('Alert teardown', () => {
	it('stops naming a title that is gone', async () => {
		const view = render(Fixture);
		expect(alertEl()).toHaveAttribute('aria-labelledby');
		await view.rerender({ title: false });
		await tick();
		expect(alertEl()).not.toHaveAttribute('aria-labelledby');
		expect(alertEl()).toHaveAttribute('aria-describedby');
	});

	it('moves focus out of a closing alert: next tabbable, else previous, else body', () => {
		const cases = [
			['both', 'after'],
			['before', 'before'],
			['none', null]
		] as const;
		for (const [surround, expected] of cases) {
			const view = render(Fixture, { surround });
			closeEl().focus();
			closeEl().dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
			flushSync();
			expect(alertEl()).toBeNull();
			const active = document.activeElement as HTMLElement;
			expect(expected ? active.dataset.testid : active).toBe(expected ?? document.body);
			view.unmount();
		}
	});
});
