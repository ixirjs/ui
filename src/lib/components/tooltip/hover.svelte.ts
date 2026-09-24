import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { TooltipBond } from '$ixirjs/ui/components/overlay/popup/types';

// Implementation-only: shared by the Tooltip parts, never re-exported.

/** How long a tooltip stays open after the pointer leaves, so it can move onto the content. */
const CLOSE_DELAY = 150;

/**
 * The hover schedule one tooltip's trigger and content share (WCAG 1.4.13: hoverable). Leaving
 * either schedules the close; entering either cancels it. Timers are the root's; `clear` on teardown.
 */
export function createTooltipHover(bond: TooltipBond) {
	let openTimer: ReturnType<typeof setTimeout> | undefined;
	let closeTimer: ReturnType<typeof setTimeout> | undefined;
	// Keyboard focus on the trigger keeps the tooltip up: a pointer leaving must not dismiss it
	// while focus is still there (WCAG 1.4.13: persistent). Blur closes it.
	let focused = false;
	const clear = () => {
		clearTimeout(openTimer);
		clearTimeout(closeTimer);
	};
	return {
		clear,
		/** The trigger's focus state, written by its `onfocus`/`onblur`. */
		focus(value: boolean) {
			focused = value;
		},
		/** Pointer onto the trigger: open after `delay`, or stay open. (The content only `clear`s.) */
		enter(event: Event, delay = 0) {
			clear();
			if (bond.isOpen) return;
			openTimer = setTimeout(() => {
				bond.stageOpenChange({ event, reason: 'pointer-enter' });
				bond.open();
			}, delay);
		},
		/** Pointer off the trigger or the content: close unless it re-enters either in time. */
		leave(event: Event) {
			clear();
			if (focused) return;
			closeTimer = setTimeout(() => {
				bond.stageOpenChange({ event, reason: 'pointer-leave' });
				bond.close();
			}, CLOSE_DELAY);
		}
	};
}

export type TooltipHover = ReturnType<typeof createTooltipHover>;
export const TooltipHoverContext = Kernel.context<TooltipHover>('bond/tooltip-hover');
