import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Fixture from '$ixirjs/ui/test/components/popover-dialog/popover-dialog-preset-motion.test.svelte';

const surface = () => document.querySelector('dialog') as HTMLDialogElement;
const click = (part: string) =>
	(document.querySelector(`[data-testid="popover-dialog-${part}"]`) as HTMLElement).click();

describe('PopoverDialog with preset-supplied content motion', () => {
	// The `<dialog>` used to be shown by `animateDialogContent`, so a preset that replaced the
	// content's motion left the surface `display: none` for the page's lifetime.
	it('still shows the dialog surface when a preset replaces the built-in driver', async () => {
		const animate = vi.fn();
		const { unmount } = render(Fixture, { motion: { animate } });
		expect(surface().open).toBe(false);
		click('trigger');
		await expect.poll(() => surface().open).toBe(true);
		await expect.poll(() => getComputedStyle(surface()).display).toBe('block');
		unmount();
	});

	// An out-transition only runs when a node is removed, and overlay content stays mounted — so a
	// preset `exit` is silently dead. DEV says so rather than letting it look like a motion bug.
	it('warns that a preset-declared transition never plays', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const { unmount } = render(Fixture, { motion: { enter: () => ({}), exit: () => ({}) } });
		// The content is built on first open (`Dialog.Content` defers it), so the warning comes then.
		click('trigger');
		await expect
			.poll(() => warn.mock.calls.some((c) => String(c[0]).includes('`exit` never plays')))
			.toBe(true);
		warn.mockRestore();
		unmount();
	});
});
