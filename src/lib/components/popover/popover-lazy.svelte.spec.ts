import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import MenuKeyboard from '$ixirjs/ui/test/menu/menu-keyboard.test.svelte';
import Probe, {
	capturedBond,
	resetCapturedBond
} from '$ixirjs/ui/test/components/popover/popover-atom-probe.test.svelte';

import Deferred, {
	capturedBond as deferredBond
} from '$ixirjs/ui/test/components/popover/popover-deferred.test.svelte';

const byId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const tooltip = () => document.querySelector<HTMLElement>('[role="tooltip"]');

/** Popover and Tooltip mount their surface only while open or exiting; every other popup is eager. */
describe('lazy popup surfaces', () => {
	it('mounts a tooltip only while it is open, and names it only while it renders', async () => {
		const screen = render(MenuKeyboard, { kind: 'tooltip' });
		const trigger = byId('trigger');
		expect(tooltip()).toBeNull();
		expect(trigger).not.toHaveAttribute('aria-describedby');

		trigger.focus();
		await expect.poll(() => tooltip()?.dataset.state).toBe('open');
		// Polled, not read once: the trigger's attrs and the surface settle in separate flushes.
		await expect.poll(() => trigger.getAttribute('aria-describedby')).toBe(tooltip()!.id);

		byId('after').focus();
		await expect.poll(tooltip, { timeout: 3000 }).toBeNull();
		await expect.poll(() => trigger.getAttribute('aria-describedby')).toBeNull();
		screen.unmount();
	});

	it('keeps a closing popover mounted through its exit, then unmounts it', async () => {
		resetCapturedBond();
		const screen = render(Probe);
		const popover = capturedBond!;
		await frame();
		expect(popover.element('content')).toBeInstanceOf(HTMLElement);

		popover.close();
		flushSync();
		expect(popover.isExiting).toBe(true);
		expect(popover.element('content')).toBeInstanceOf(HTMLElement);

		await expect.poll(() => popover.element('content'), { timeout: 3000 }).toBeNull();
		await expect.poll(() => popover.isExiting).toBe(false);

		// Reopening mounts it again.
		popover.open();
		await expect.poll(() => popover.element('content')).toBeInstanceOf(HTMLElement);
		screen.unmount();
	});

	it("defers a closed popover's surface until it first opens, then keeps it", async () => {
		const screen = render(Deferred);
		const popover = deferredBond!;
		await frame();
		// The trigger still names the content it controls ...
		expect(document.querySelector('button')).toHaveAttribute(
			'aria-controls',
			popover.partId('content')!
		);
		// ... but nothing of the surface was set up: its overlay part never announced itself.
		expect(popover.partId('overlay')).toBeUndefined();

		popover.open();
		await expect.poll(() => popover.element('content')).toBeInstanceOf(HTMLElement);
		popover.close();
		await expect.poll(() => popover.element('content'), { timeout: 3000 }).toBeNull();
		// Kept after the first open: closing runs the exit exactly as before.
		expect(popover.partId('overlay')).toBeDefined();
		screen.unmount();
	});

	it('leaves a closed select mounted: its items resolve labels while closed', async () => {
		const screen = render(MenuKeyboard, { kind: 'select' });
		await frame();
		expect(document.querySelector('[role="listbox"]')).toBeInstanceOf(HTMLElement);
		expect(byId('a')).toBeInstanceOf(HTMLElement);
		screen.unmount();
	});
});
