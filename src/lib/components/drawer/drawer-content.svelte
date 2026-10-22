<script lang="ts" generics="E extends HtmlElementTagName = 'div', B extends Base = Base">
	import { untrack } from 'svelte';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { Base, BasePropsOf, HtmlElementTagName } from '$ixirjs/ui/authoring';
	import { DrawerContext } from './bond.svelte';
	import type { SlideoverContentProps } from './types';
	import { type DrawerSide } from './motion.svelte';
	import Surface from './drawer-content-surface.svelte';

	const props: SlideoverContentProps<E, B> & { side?: DrawerSide } & BasePropsOf<B> = $props();

	const bond = DrawerContext.getOrThrow('<Drawer.Content /> must be used within a <Drawer.Root />');

	// Announced here, not by the surface, so the content id resolves while the surface is deferred.
	const id = untrack(() => props.id as string | undefined) ?? Kernel.id(bond.id, 'drawer-content');
	const detach = bond.attachPart('content', id);
	$effect(() => detach);

	// The panel is built on first open, then kept, so it closes exactly as before: a closed drawer
	// paid ~84% of its mount for content never shown. Same rule as `Popover.Content`. Closed at init
	// means the surface mounts on an open, and its first motion run is that opening.
	const late = !untrack(() => bond.isOpen);
	let opened = false;
	const live = $derived((opened ||= bond.isOpen));
</script>

{@render (live ? surface : undefined)?.()}

{#snippet surface()}
	<Surface {...props} {late} />
{/snippet}
