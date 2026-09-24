<script lang="ts">
	import { PopupBond } from '$ixirjs/ui/components/overlay/popup/bond.svelte';
	import { OverlayContext } from '$ixirjs/ui/components/overlay/model.svelte';
	import { on } from 'svelte/events';
	import {
		escapeKeydown,
		useEscapeStack,
		useOutsidePress
	} from '$ixirjs/ui/components/overlay/behavior.svelte';
	import { PopoverContext, type PopoverBondBase } from '$ixirjs/ui/components/popover/bond.svelte';
	import { createTooltipHover, TooltipHoverContext } from './hover.svelte';
	import type { TooltipRootProps } from './types';

	// The nearest overlay host: an owning overlay gates this popover's open state.
	const owner = OverlayContext.get();

	const ID = $props.id();

	let {
		open = $bindable(false),
		disabled = false,
		placements = ['bottom-start', 'bottom-end', 'top-start', 'top-end', 'bottom', 'top'],
		placement = 'bottom',
		offset = 2,
		position = 'absolute',
		portal = undefined,
		presets = undefined,
		onopenchange = undefined,
		children = undefined
	}: TooltipRootProps = $props();

	// Live props: read through getters wherever the Bond needs them.
	const bondProps = {
		get id() {
			return ID;
		},
		get open() {
			return open && (owner?.isOpen ?? true);
		},
		get disabled() {
			return disabled;
		},
		get placement() {
			return placement;
		},
		get offset() {
			return offset;
		},
		get position() {
			return position;
		},
		get placements() {
			return placements ?? [];
		},
		get portal() {
			return portal;
		},
		get presets() {
			return presets;
		}
	};
	const bond = PopoverContext.share(PopupBond.mount('tooltip', bondProps));
	OverlayContext.share(bond);
	// Controlled state: the Bond decides, the root writes, the callback fires after the write with
	// the staged `event`/`reason` a dismissal handed it.
	bond.bindCommit((next, context) => {
		open = next;
		onopenchange?.(next, context);
	});
	// Not `usePositioned`: a tooltip never takes focus, so it neither moves focus in on open nor
	// hands it back to the trigger on close — a hover-close would otherwise steal focus.
	useEscapeStack(bond);
	// Dismissible without moving the pointer or focus (WCAG 1.4.13): Escape anywhere while open.
	const escape = escapeKeydown(bond);
	$effect(() => {
		if (bond.isOpen) return on(window, 'keydown', escape);
	});
	const hover = TooltipHoverContext.share(createTooltipHover(bond));
	$effect(() => hover.clear);
	useOutsidePress(bond, {
		event: 'click',
		onDismiss: (event, o) => (o as PopoverBondBase).onclickoutside?.(event, o as PopoverBondBase)
	});

	export const getBond = () => bond;
</script>

{@render children?.({ popover: bond })}
