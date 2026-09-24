import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import HealthProbe from '$ixirjs/ui/test/components/portal/modal-sink-health.test.svelte';
import DegradedProbe from '$ixirjs/ui/test/components/portal/modal-sink-degraded.test.svelte';

const LATE_SINK_MARKER = 'surface element still does not exist';
const lateSinkCalls = (spy: ReturnType<typeof vi.spyOn>) =>
	spy.mock.calls
		.map((call) => String(call[0]))
		.filter((message) => message.includes(LATE_SINK_MARKER));

// #3 seam: portal surfaces render only once the sink resolves — one flush after the portal root
// mounts — so a modal opened at mount gets its surface, and with it the inert/dialog-show effects,
// on a later flush. These assert the outcomes still land (open-at-mount through the registry path)
// and that the DEV diagnostic reports only the genuinely stranded case.
describe('modal sink timing — open at mount through a registered portal', () => {
	// Fake only the DEV grace timer's clock; rAF and microtasks stay real.
	beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	it('lands dialog and drawer surfaces one flush after open: shown, ported, siblings inerted, no late-sink warning', async () => {
		const warn = vi.spyOn(console, 'warn');
		const { unmount } = render(HealthProbe);
		await tick();
		await Promise.resolve();
		await tick();

		const dialog = document.querySelector<HTMLDialogElement>('[data-testid="dialog"]');
		const drawer = document.querySelector<HTMLElement>('[data-testid="drawer"]');
		const dialogSink = document.querySelector<HTMLElement>('[data-testid="dialog-sink"]');
		const drawerSink = document.querySelector<HTMLElement>('[data-testid="drawer-sink"]');
		const dialogBackground = document.querySelector<HTMLElement>(
			'[data-testid="dialog-background"]'
		);
		const drawerBackground = document.querySelector<HTMLElement>(
			'[data-testid="drawer-background"]'
		);

		// Both surfaces ported into their registered sinks, on the flush after open.
		expect(dialog).not.toBeNull();
		expect(dialog?.open).toBe(true);
		expect(dialog?.parentElement).toBe(dialogSink);
		expect(drawer).not.toBeNull();
		expect(drawer?.dataset.open).toBe('true');
		expect(drawer?.parentElement).toBe(drawerSink);

		// The modal effects that need the root element (inert siblings) landed with it.
		expect(dialogBackground?.inert).toBe(true);
		expect(drawerBackground?.inert).toBe(true);

		// Let the DEV grace window elapse: the healthy flow must not report the seam.
		await vi.advanceTimersByTimeAsync(150);
		expect(lateSinkCalls(warn)).toHaveLength(0);

		unmount();
	});

	it('reports the seam once when an open modal never acquires its surface (sinkless portal)', async () => {
		const warn = vi.spyOn(console, 'warn');
		const { unmount, rerender } = render(DegradedProbe);

		// The explicit target resolves to a real portal whose Inner never mounts: content never
		// renders, the root element never appears, and the diagnostic must say so (once).
		await vi.advanceTimersByTimeAsync(150);
		expect(lateSinkCalls(warn)).toHaveLength(1);
		await rerender({ open: false });
		await rerender({ open: true });
		await vi.advanceTimersByTimeAsync(150);
		expect(lateSinkCalls(warn)).toHaveLength(1);

		unmount();
	});

	it.each(['dialog', 'drawer', 'popover-dialog'] as const)(
		'%s recovers when the sink arrives after the initial open effects',
		async (family) => {
			const warn = vi.spyOn(console, 'warn');
			const { rerender, unmount } = render(DegradedProbe, { family });
			await tick();
			expect(document.querySelector('[data-testid="dialog"]')).toBeNull();
			await rerender({ sink: true });
			await tick();
			const dialog = document.querySelector<HTMLDialogElement>('[data-testid="dialog"]')!;
			expect(dialog.dataset.open).toBe('true');
			if (dialog instanceof HTMLDialogElement) expect(dialog.open).toBe(true);
			expect(dialog.parentElement?.dataset.testid).toBe('late-sink');
			expect(document.querySelector<HTMLElement>('[data-testid="late-background"]')?.inert).toBe(
				true
			);
			// Native dialog.show() focuses the dialog; the non-native drawer does not steal focus
			// on mount-open (useFocusOnOpen only reacts to a later closed-to-open transition).
			if (dialog instanceof HTMLDialogElement) expect(document.activeElement).toBe(dialog);
			await vi.advanceTimersByTimeAsync(150);
			expect(lateSinkCalls(warn)).toHaveLength(0);
			unmount();
		}
	);

	it('cancels a pending warning on close and on teardown', async () => {
		const warn = vi.spyOn(console, 'warn');
		const { rerender, unmount } = render(DegradedProbe);
		await tick();
		await rerender({ open: false });
		await vi.advanceTimersByTimeAsync(150);
		expect(lateSinkCalls(warn)).toHaveLength(0);
		await rerender({ open: true });
		unmount();
		await vi.advanceTimersByTimeAsync(150);
		expect(lateSinkCalls(warn)).toHaveLength(0);
	});
});
