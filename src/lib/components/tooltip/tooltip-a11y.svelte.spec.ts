import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from '@vitest/browser/context';
import MenuKeyboard from '$ixirjs/ui/test/menu/menu-keyboard.test.svelte';

const byId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
async function settle() {
	await frame();
	await frame();
}
const tooltip = () => document.querySelector<HTMLElement>('[role="tooltip"]');
const isOpen = () => tooltip()?.getAttribute('data-state') === 'open';

describe('Tooltip accessibility', () => {
	it('describes its trigger and is not a popup control', async () => {
		const screen = render(MenuKeyboard, { kind: 'tooltip' });
		const trigger = byId('trigger');
		trigger.focus();
		await settle();
		expect(isOpen()).toBe(true);
		expect(trigger.getAttribute('aria-describedby')).toBe(tooltip()!.id);
		expect(trigger).not.toHaveAttribute('aria-haspopup');
		expect(trigger).not.toHaveAttribute('aria-expanded');
		// Focus stays on the trigger: a tooltip never takes it.
		expect(document.activeElement).toBe(trigger);
		screen.unmount();
	});

	it('opens on focus and closes on blur', async () => {
		const screen = render(MenuKeyboard, { kind: 'tooltip' });
		byId('trigger').focus();
		await settle();
		expect(isOpen()).toBe(true);
		byId('after').focus();
		await settle();
		expect(isOpen()).toBe(false);
		expect(document.activeElement).toBe(byId('after'));
		screen.unmount();
	});

	it('closes on Escape', async () => {
		const screen = render(MenuKeyboard, { kind: 'tooltip' });
		byId('trigger').focus();
		await settle();
		await userEvent.keyboard('{Escape}');
		await settle();
		expect(isOpen()).toBe(false);
		screen.unmount();
	});

	it('does not toggle on click', async () => {
		const screen = render(MenuKeyboard, { kind: 'tooltip' });
		byId('trigger').focus();
		await settle();
		byId('trigger').click();
		await settle();
		expect(isOpen()).toBe(true);
		screen.unmount();
	});

	it('stays open while the pointer crosses onto the content (WCAG 1.4.13)', async () => {
		const screen = render(MenuKeyboard, { kind: 'tooltip' });
		byId('trigger').dispatchEvent(new PointerEvent('pointerenter'));
		await settle();
		expect(isOpen()).toBe(true);
		byId('trigger').dispatchEvent(new PointerEvent('pointerleave'));
		tooltip()!.dispatchEvent(new PointerEvent('pointerenter'));
		await wait(250);
		expect(isOpen()).toBe(true);
		tooltip()!.dispatchEvent(new PointerEvent('pointerleave'));
		await wait(250);
		await settle();
		expect(isOpen()).toBe(false);
		screen.unmount();
	});

	it('stays open on pointer leave while its trigger has focus (WCAG 1.4.13)', async () => {
		const screen = render(MenuKeyboard, { kind: 'tooltip' });
		const trigger = byId('trigger');
		trigger.focus();
		await settle();
		trigger.dispatchEvent(new PointerEvent('pointerenter'));
		trigger.dispatchEvent(new PointerEvent('pointerleave'));
		await wait(250);
		await settle();
		expect(isOpen()).toBe(true);
		byId('after').focus();
		await settle();
		expect(isOpen()).toBe(false);
		screen.unmount();
	});

	it('does not hold open on a mouse click: only keyboard focus keeps it up', async () => {
		const screen = render(MenuKeyboard, { kind: 'tooltip' });
		const trigger = byId('trigger');
		await userEvent.click(trigger);
		expect(document.activeElement).toBe(trigger);
		trigger.dispatchEvent(new PointerEvent('pointerleave'));
		await wait(250);
		await settle();
		expect(isOpen()).toBe(false);
		screen.unmount();
	});
});
