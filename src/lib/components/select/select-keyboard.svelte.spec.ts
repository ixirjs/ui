import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from '@vitest/browser/context';
import MenuKeyboard from '$ixirjs/ui/test/menu/menu-keyboard.test.svelte';

const byId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
async function settle() {
	await frame();
	await frame();
}

/**
 * APG select-only combobox: focus stays on the trigger, which is the combobox and names the
 * highlighted option through `aria-activedescendant`; the listbox never holds it.
 */
describe('Select keyboard (select-only combobox)', () => {
	it('opens on ArrowDown and names the highlighted option from the trigger', async () => {
		const screen = render(MenuKeyboard, { kind: 'select' });
		const trigger = byId('trigger');
		trigger.focus();
		expect(trigger).toHaveAttribute('role', 'combobox');
		await userEvent.keyboard('{ArrowDown}');
		await settle();
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		expect(document.activeElement).toBe(trigger);
		expect(trigger.getAttribute('aria-activedescendant')).toBe(byId('a').id);
		expect(trigger.getAttribute('aria-controls')).toBe(
			document.querySelector('[role="listbox"]')!.id
		);
		expect(document.querySelector('[role="listbox"]')).not.toHaveAttribute('aria-activedescendant');
		await userEvent.keyboard('{ArrowDown}');
		expect(trigger.getAttribute('aria-activedescendant')).toBe(byId('b').id);
		expect(byId('b')).toHaveAttribute('data-highlighted', 'true');
		screen.unmount();
	});

	it('selects the highlighted option on Enter, closes, and keeps focus', async () => {
		const screen = render(MenuKeyboard, { kind: 'select' });
		const trigger = byId('trigger');
		trigger.focus();
		await userEvent.keyboard('{ArrowDown}');
		await settle();
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{Enter}');
		await settle();
		expect(byId('value').textContent).toBe('b');
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
		expect(document.activeElement).toBe(trigger);
		screen.unmount();
	});

	it('reopens with the highlight on the committed option', async () => {
		const screen = render(MenuKeyboard, { kind: 'select' });
		const trigger = byId('trigger');
		trigger.focus();
		await userEvent.keyboard('{ArrowDown}');
		await settle();
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{Enter}');
		await settle();
		await userEvent.keyboard('{ArrowDown}');
		await settle();
		expect(trigger.getAttribute('aria-activedescendant')).toBe(byId('b').id);
		screen.unmount();
	});

	it('closes on Escape and on Tab with focus on the trigger', async () => {
		const screen = render(MenuKeyboard, { kind: 'select' });
		const trigger = byId('trigger');
		trigger.focus();
		await userEvent.keyboard('{ArrowDown}');
		await settle();
		await userEvent.keyboard('{Escape}');
		await settle();
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
		expect(document.activeElement).toBe(trigger);
		await userEvent.keyboard('{ArrowDown}');
		await settle();
		await userEvent.keyboard('{Tab}');
		await settle();
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
		screen.unmount();
	});
});
