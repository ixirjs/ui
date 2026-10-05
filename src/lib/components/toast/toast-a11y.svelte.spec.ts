import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from '@vitest/browser/context';
import CallbackFixture from '$ixirjs/ui/test/components/toast/toast-callback.test.svelte';
import { Toaster } from './toaster.svelte';
import type { ToastBond } from './bond.svelte';

const setup = (props: Record<string, unknown> = {}) => {
	const { component } = render(CallbackFixture, { open: true, ...props });
	const bond = (component as unknown as { getBond(): ToastBond }).getBond();
	const root = document.getElementById(bond.rootId) as HTMLElement;
	return { bond, root };
};

// The browser cursor persists across spec files: park it away from where the toast renders, or a
// stray pointerenter pauses the auto-dismiss timer (correct behaviour, wrong test). Before fake timers.
async function parkPointer() {
	const away = document.createElement('div');
	away.style.cssText = 'position:fixed;right:0;bottom:0;width:4px;height:4px';
	document.body.append(away);
	await userEvent.hover(away);
	away.remove();
}

describe('Toast live region', () => {
	it('is a polite status by default, so a standalone toast is announced', () => {
		const { root } = setup();
		expect(root).toHaveAttribute('role', 'status');
		expect(root).toHaveAttribute('aria-live', 'polite');
		expect(root).toHaveAttribute('aria-atomic', 'true');
	});

	it("leaves announcing to the region with 'off', and is an assertive alert for errors", () => {
		const off = setup({ politeness: 'off' }).root;
		expect(off.hasAttribute('role')).toBe(false);
		expect(off.hasAttribute('aria-live')).toBe(false);
		expect(off.hasAttribute('aria-atomic')).toBe(false);

		const assertive = setup({ politeness: 'assertive' }).root;
		expect(assertive).toHaveAttribute('role', 'alert');
		expect(assertive.hasAttribute('aria-live')).toBe(false);
	});

	it('names the close control from labels, English by default', () => {
		setup({ labels: { close: 'Fermer' } });
		expect(document.querySelector('[data-testid="toast-close"]')).toHaveAttribute(
			'aria-label',
			'Fermer'
		);
	});
});

describe('Toast auto-dismiss pause (WCAG 2.2.1)', () => {
	it('holds the timer while hovered or focused and resumes with the time left', async () => {
		await parkPointer();
		vi.useFakeTimers();
		try {
			const onpausechange = vi.fn();
			const { bond, root } = setup({ duration: 1000, onpausechange });
			const close = document.querySelector<HTMLElement>('[data-testid="toast-close"]')!;

			await vi.advanceTimersByTimeAsync(600);
			root.dispatchEvent(new PointerEvent('pointerenter'));
			expect(onpausechange).toHaveBeenLastCalledWith(true);
			await vi.advanceTimersByTimeAsync(5000);
			expect(bond.isOpen).toBe(true);

			// Focus inside keeps it held after the pointer leaves.
			close.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
			root.dispatchEvent(new PointerEvent('pointerleave'));
			await vi.advanceTimersByTimeAsync(5000);
			expect(bond.isOpen).toBe(true);

			close.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
			expect(onpausechange).toHaveBeenLastCalledWith(false);
			expect(onpausechange).toHaveBeenCalledTimes(2);
			await vi.advanceTimersByTimeAsync(399);
			expect(bond.isOpen).toBe(true);
			await vi.advanceTimersByTimeAsync(1);
			expect(bond.isOpen).toBe(false);
		} finally {
			vi.useRealTimers();
		}
	});
});

describe('Toaster', () => {
	it('remove is an alias of dismiss', () => {
		const toaster = new Toaster();
		const id = toaster.add('info');
		const dismiss = vi.spyOn(toaster, 'dismiss');
		toaster.remove(id);
		expect(dismiss).toHaveBeenCalledWith(id);
		expect(toaster.toasts).toEqual([]);
	});

	it('keeps at most `limit` toasts, dismissing the oldest first', () => {
		const toaster = new Toaster({ limit: 2 });
		const [, b, c] = ['a', 'b', 'c'].map((id) => toaster.add('info', { id, duration: 0 })) as [
			string,
			string,
			string
		];
		expect(toaster.toasts.map((t) => t.id)).toEqual([b, c]);
		// Updating an existing id is not an addition: nothing else is dismissed.
		toaster.add('error', { id: b });
		expect(toaster.toasts.map((t) => t.id)).toEqual([b, c]);
	});
});
