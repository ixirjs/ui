<script lang="ts">
	import { PopoverContext } from '$ixirjs/ui/components/popover/bond.svelte';
	import { Trigger } from '$ixirjs/ui/components/popover/atoms';
	import { TooltipHoverContext } from './hover.svelte';
	import type { TooltipTriggerProps } from './types';

	const popoverBond = PopoverContext.get();
	const hover = TooltipHoverContext.get();

	let {
		children,
		delay = undefined,
		onpointerenter: enter = undefined,
		onpointerleave: leave = undefined,
		onfocus: focusin = undefined,
		onblur: blur = undefined,
		...restProps
	}: TooltipTriggerProps<'button'> = $props();

	// Hover opens after `delay` and leaving closes after a grace period the content shares, so the
	// pointer can cross onto the tooltip. Focus opens and blur closes at once. The consumer's own
	// handlers run first; the Popover trigger's (position tracking on enter) compose after these.
	function onpointerenter(event: PointerEvent) {
		enter?.(event as Parameters<NonNullable<typeof enter>>[0]);
		hover?.enter(event, delay);
	}
	function onpointerleave(event: PointerEvent) {
		leave?.(event as Parameters<NonNullable<typeof leave>>[0]);
		hover?.leave(event);
	}
	// Only keyboard focus opens and holds the tooltip: a mouse click focuses the trigger too, and
	// holding on that would keep the tooltip up after the pointer leaves. Hover owns that case.
	function onfocus(event: FocusEvent) {
		focusin?.(event as Parameters<NonNullable<typeof focusin>>[0]);
		if (!(event.currentTarget as Element).matches(':focus-visible')) return;
		hover?.focus(true);
		if (!popoverBond) return;
		hover?.clear();
		popoverBond.stageOpenChange({ event, reason: 'focus' });
		popoverBond.open();
	}
	function onblur(event: FocusEvent) {
		blur?.(event as Parameters<NonNullable<typeof blur>>[0]);
		hover?.focus(false);
		if (!popoverBond) return;
		hover?.clear();
		popoverBond.stageOpenChange({ event, reason: 'blur' });
		popoverBond.close();
	}
</script>

<Trigger {onpointerenter} {onpointerleave} {onfocus} {onblur} {...restProps}>
	{@render children?.({})}
</Trigger>
