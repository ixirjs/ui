<script lang="ts" generics="E extends HtmlElementTagName = 'div', B extends Base = Base">
	import { untrack } from 'svelte';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { Base, BasePropsOf, HtmlElementTagName } from '$ixirjs/ui/authoring';
	import type { Motion } from '$ixirjs/ui/preset';
	import { PortalHost } from '$ixirjs/ui/components/portal/instance';
	import { focusContentOnMount } from '$ixirjs/ui/components/overlay/behavior.svelte';
	import { DrawerContext } from './bond.svelte';
	import type { SlideoverContentProps } from './types';
	import { animateDrawerContent, type DrawerSide } from './motion.svelte';

	let {
		as = undefined,
		base = undefined,
		motion = undefined,
		children = undefined,
		late = false,
		...restProps
	}: SlideoverContentProps<E, B> & {
		side?: DrawerSide;
		late?: boolean;
	} & BasePropsOf<B> = $props();

	const bond = DrawerContext.getOrThrow('<Drawer.Content /> must be used within a <Drawer.Root />');
	// Announced by the gate (`drawer-content.svelte`), which computes the same id.
	const id =
		untrack(() => restProps.id as string | undefined) ?? Kernel.id(bond.id, 'drawer-content');

	// A late surface mounts on its first open, so mount runs `animate` (the slide in), not `initial`.
	// Read once: the gate decides it at its own init.
	const defaults = untrack(() => late)
		? { animate: animateDrawerContent({}) }
		: { animate: animateDrawerContent({}), initial: animateDrawerContent({ duration: 0 }) };

	// A driver, not a transition: the panel slides on every open/close, so this part dispatches.
	// The open-state class is the part's own `attrs.class` (after the base, before the preset — no
	// shipped preset touches `pointer-events`), so the consumer's props pass through untouched.
	const el = Kernel.element(() => restProps, {
		preset: 'drawer.content',
		class: 'bg-card text-foreground border-border pointer-events-none absolute',
		state: bond,
		as: () => as,
		base: () => base,
		layer: () => bond.props.presets?.content,
		motion: () => motion as Motion<never> | undefined,
		defaultMotion: () => defaults,
		attrs: () => ({
			class: bond.isOpen ? 'pointer-events-auto' : '',
			id,
			role: 'document',
			onmount: (node: HTMLElement) => focusContentOnMount(bond, node)
		})
	});
	// Bound once: an identifier callee in `{@render}` compiles to a direct call — no snippet block,
	// no hydration anchor.
	const leaf = Kernel.render(el);
</script>

{@render leaf(el, drawerBody)}

{#snippet drawerBody()}
	<PortalHost>
		{@render children?.({ drawer: bond })}
	</PortalHost>
{/snippet}
