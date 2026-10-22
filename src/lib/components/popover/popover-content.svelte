<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { PopoverContext } from './bond.svelte';
	import type { PopoverContentProps } from './types';
	import Surface from './popover-content-surface.svelte';

	const bond = PopoverContext.getOrThrow('<PopoverOverlay /> must be used within a <Popover />');

	const props: PopoverContentProps<'div'> = $props();

	// Announced here, not by the surface, so the trigger's `aria-controls` names the content while
	// a lazy surface is still deferred.
	const release = bond.attachPart('content', Kernel.id(bond.id, `${bond.name}-content`));
	$effect(() => release);

	// A lazy profile (Popover, Tooltip) builds its surface — overlay, portal surface, positioning,
	// the content element — on first open, then keeps it, so it closes exactly as before. That setup
	// was ~78% of a closed popover's mount, paid by every popover never opened. Eager profiles
	// (menus, Select, DatePicker) mount it at once: their items resolve while closed.
	let opened = false;
	const live = $derived((opened ||= bond.isSurfaceMounted !== false));
</script>

{@render (live ? surface : undefined)?.()}

{#snippet surface()}
	<Surface {...props} />
{/snippet}
