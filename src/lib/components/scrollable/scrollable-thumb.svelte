<script lang="ts">
	import { untrack } from 'svelte';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import {
		capturePointer,
		dragDetail,
		releasePointer,
		shouldSkipPolicy
	} from '$ixirjs/ui/capability';
	import { ScrollableContext } from './bond.svelte';
	import type { ScrollableThumbProps } from './types';

	let {
		as = undefined,
		base = undefined,
		orientation = 'vertical',
		children,
		...restProps
	}: ScrollableThumbProps = $props();
	const bond = ScrollableContext.getOrThrow('ScrollableThumb must be used within a ScrollableRoot');

	// The axis is fixed at init, like the Atom it replaces was.
	const axis = untrack(() => orientation) === 'horizontal' ? 'x' : 'y';

	// Thumb drag: pointer events with capture and cancel handling.
	const disabled = () => bond.props.disabled;
	let start: { pointerId: number; x: number; y: number } | undefined;
	const delta = (event: PointerEvent) => {
		const detail = dragDetail(start!, event, axis);
		return axis === 'x' ? detail.deltaX : detail.deltaY;
	};
	// Moves coalesce to one drag per frame; the last delta wins.
	let pending: number | undefined;
	let frame = 0;
	function flush() {
		frame = 0;
		if (pending !== undefined) bond.dragThumbBy(axis, pending);
		pending = undefined;
	}
	function end(event: PointerEvent, apply: boolean) {
		releasePointer(event);
		start = undefined;
		cancelAnimationFrame(frame);
		if (apply) flush();
		frame = 0;
		pending = undefined;
		bond.endThumbDrag();
	}
	function onpointerdown(event: PointerEvent) {
		if (shouldSkipPolicy(disabled, bond as never, event)) return;
		start = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
		capturePointer(event);
		bond.beginThumbDrag(axis);
	}
	function onpointermove(event: PointerEvent) {
		if (!start || event.pointerId !== start.pointerId) return;
		if (shouldSkipPolicy(disabled, bond as never, event)) {
			// Disabled mid-drag: finish the drag too, or `isScrolling` pins the scrollbars open.
			end(event, false);
			return;
		}
		pending = delta(event);
		frame ||= requestAnimationFrame(flush);
	}
	function onpointerup(event: PointerEvent) {
		if (!start || event.pointerId !== start.pointerId) return;
		// Always ends: the drag began, so a release that the policy would skip still closes it.
		// A move still waiting on its frame lands first.
		end(event, true);
	}
	function onpointercancel(event: PointerEvent) {
		if (!start || event.pointerId !== start.pointerId) return;
		end(event, true);
	}

	const el = Kernel.element(() => restProps, {
		preset: 'scrollable.thumb',
		class: `scrollable-thumb bg-foreground/10 hover:bg-foreground/20 absolute cursor-grab rounded-md active:cursor-grabbing ${axis === 'x' ? 'scrollable-thumb-x h-full' : 'scrollable-thumb-y w-full'}`,
		state: bond,
		layer: () => bond.props.presets?.thumb,
		as: () => as,
		base: () => base,
		attrs: () => {
			const position = axis === 'x' ? bond.getThumbXPosition() : bond.getThumbYPosition();
			const size = axis === 'x' ? bond.getThumbXSize() : bond.getThumbYSize();
			return {
				id: bond.partId(axis === 'x' ? 'thumbX' : 'thumbY'),
				'data-direction': axis === 'x' ? 'horizontal' : 'vertical',
				style: `${axis === 'x' ? 'left' : 'top'}: ${position}%; ${axis === 'x' ? 'width' : 'height'}: ${size}%;`,
				onpointerdown,
				onpointermove,
				onpointerup,
				onpointercancel
			};
		}
	});
	// Bound once: an identifier callee compiles to a direct call — no snippet block, no anchor.
	const leaf = Kernel.render(el);
</script>

{@render leaf(el, children)}
