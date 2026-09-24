import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from '@vitest/browser/context';
import MenuKeyboard from '$ixirjs/ui/test/menu/menu-keyboard.test.svelte';
import MenuLazyContent from '$ixirjs/ui/test/menu/menu-lazy-content.test.svelte';

const byId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
async function settle() {
	await frame();
	await frame();
}

/**
 * APG menu button, roving tabindex: the highlighted item is the one tab stop and holds real focus;
 * Enter/Space click it (the consumer's `onclick` runs) then close; Tab and Escape close.
 */
describe.each(['dropdown-menu', 'context-menu'] as const)('%s keyboard', (kind) => {
	async function open() {
		const trigger = byId('trigger');
		trigger.focus();
		if (kind === 'context-menu')
			trigger.dispatchEvent(
				new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 10, clientY: 10 })
			);
		else await userEvent.keyboard('{Enter}');
		await settle();
	}

	it('focuses the first item on open, one tab stop', async () => {
		const screen = render(MenuKeyboard, { kind });
		await open();
		expect(document.activeElement).toBe(byId('edit'));
		expect(byId('edit')).toHaveAttribute('tabindex', '0');
		expect(byId('copy')).toHaveAttribute('tabindex', '-1');
		expect(byId('edit')).toHaveAttribute('data-highlighted', 'true');
		expect(document.querySelector('[role="menu"]')).not.toHaveAttribute('aria-activedescendant');
		screen.unmount();
	});

	it('moves focus with the highlight on ArrowDown/ArrowUp', async () => {
		const screen = render(MenuKeyboard, { kind });
		await open();
		await userEvent.keyboard('{ArrowDown}');
		expect(document.activeElement).toBe(byId('copy'));
		expect(byId('copy')).toHaveAttribute('tabindex', '0');
		expect(byId('edit')).toHaveAttribute('tabindex', '-1');
		await userEvent.keyboard('{ArrowUp}');
		expect(document.activeElement).toBe(byId('edit'));
		screen.unmount();
	});

	it('runs the item onclick on Enter, then closes', async () => {
		const onclick = vi.fn();
		const screen = render(MenuKeyboard, { kind, onclick });
		await open();
		await userEvent.keyboard('{Enter}');
		await settle();
		expect(onclick).toHaveBeenCalledTimes(1);
		expect(byId('trigger')).toHaveAttribute('aria-expanded', 'false');
		screen.unmount();
	});

	it('returns focus to the trigger on Escape', async () => {
		const screen = render(MenuKeyboard, { kind });
		await open();
		await userEvent.keyboard('{Escape}');
		await settle();
		expect(byId('trigger')).toHaveAttribute('aria-expanded', 'false');
		expect(document.activeElement).toBe(byId('trigger'));
		screen.unmount();
	});

	it('lands on an item again when reopened', async () => {
		const screen = render(MenuKeyboard, { kind });
		await open();
		await userEvent.keyboard('{Escape}');
		await settle();
		await open();
		expect(document.activeElement?.getAttribute('role')).toBe('menuitem');
		screen.unmount();
	});

	it('closes on Tab instead of walking the items', async () => {
		const screen = render(MenuKeyboard, { kind });
		await open();
		await userEvent.keyboard('{Tab}');
		await settle();
		expect(byId('trigger')).toHaveAttribute('aria-expanded', 'false');
		expect(byId('copy')).not.toBe(document.activeElement);
		screen.unmount();
	});
});

describe.each([
	['mounted content', () => render(MenuKeyboard, { kind: 'dropdown-menu' })],
	// Items register only after the trigger opened the menu: the edge is staged for the content.
	['content mounted on open', () => render(MenuLazyContent)]
])('dropdown-menu arrow open, %s', (_, mount) => {
	it('lands on the last item when ArrowUp opens it, the first on ArrowDown (APG)', async () => {
		const screen = mount();
		byId('trigger').focus();
		await userEvent.keyboard('{ArrowUp}');
		await settle();
		expect(document.activeElement).toBe(byId('delete'));
		await userEvent.keyboard('{Escape}');
		await settle();
		await userEvent.keyboard('{ArrowDown}');
		await settle();
		expect(document.activeElement).toBe(byId('edit'));
		screen.unmount();
	});
});

describe('context-menu reopen', () => {
	it('moves focus to the first item when reopened at a new spot', async () => {
		const screen = render(MenuKeyboard, { kind: 'context-menu' });
		const contextmenu = (x: number) =>
			byId('trigger').dispatchEvent(
				new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: x })
			);
		contextmenu(10);
		await settle();
		await userEvent.keyboard('{ArrowDown}');
		expect(document.activeElement).toBe(byId('copy'));
		// A right-click on the trigger takes focus off the menu before the menu re-opens.
		byId('trigger').focus();
		contextmenu(40);
		await settle();
		expect(document.activeElement).toBe(byId('edit'));
		screen.unmount();
	});
});
