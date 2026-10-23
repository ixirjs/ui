<script lang="ts" generics="E extends HtmlElementTagName = 'div', B extends Base = Base">
	import { untrack } from 'svelte';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { Base, BasePropsOf, HtmlElementTagName } from '$ixirjs/ui/authoring';
	import { DrawerContext } from './bond.svelte';
	import type { SlideoverContentProps } from './types';
	import { type DrawerSide } from './motion.svelte';
	import Surface from './drawer-content-surface.svelte';

	let {
		eager = false,
		...props
	}: SlideoverContentProps<E, B> & { side?: DrawerSide } & BasePropsOf<B> = $props();

	const bond = DrawerContext.getOrThrow('<Drawer.Content /> must be used within a <Drawer.Root />');

	// Announced here, not by the surface, so the content id resolves while the surface is deferred.
	const id = untrack(() => props.id as string | undefined) ?? Kernel.id(bond.id, 'drawer-content');
	const detach = bond.attachPart('content', id);
	$effect(() => detach);

	// The panel is built on first open, then kept, so it closes exactly as before: a closed drawer
	// paid ~84% of its mount for content never shown. Same rule as `Popover.Content`. Closed at init
	// means the surface mounts on an open, and its first motion run is that opening.
	// `eager` builds it at mount instead, for a consumer that reaches into it before it opens.
	let opened = untrack(() => eager);
	const late = !opened && !untrack(() => bond.isOpen);
	const live = $derived((opened ||= bond.isOpen));
</script>

{@render (live ? surface : undefined)?.()}

{#snippet surface()}
	<Surface {...props} contentId={id} {late} />
{/snippet}
