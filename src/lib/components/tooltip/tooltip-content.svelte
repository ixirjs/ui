<script lang="ts">
	import { Content } from '$ixirjs/ui/components/popover/atoms';
	import type { PopoverContentProps } from '$ixirjs/ui/components/popover/types';
	import { TooltipHoverContext } from './hover.svelte';

	const hover = TooltipHoverContext.get();

	// Default to the `ambient` layer so tooltips render above modals and sibling overlays;
	// everything else forwards to popover Content unchanged.
	let {
		layer = 'ambient',
		onpointerenter: enter = undefined,
		onpointerleave: leave = undefined,
		...restProps
	}: PopoverContentProps<'div'> = $props();

	// Hoverable (WCAG 1.4.13): the pointer may cross from the trigger onto the tooltip and stay.
	function onpointerenter(event: PointerEvent) {
		enter?.(event as Parameters<NonNullable<typeof enter>>[0]);
		hover?.clear();
	}
	function onpointerleave(event: PointerEvent) {
		leave?.(event as Parameters<NonNullable<typeof leave>>[0]);
		hover?.leave(event);
	}
</script>

<!-- `role="tooltip"` names what the trigger's `aria-describedby` points at (the content's own id). -->
<Content {layer} role="tooltip" {onpointerenter} {onpointerleave} {...restProps} />
