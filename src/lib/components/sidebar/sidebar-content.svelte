<script lang="ts" generics="E extends HtmlElementTagName = 'div', B extends Base = Base">
	import { untrack } from 'svelte';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { Base, BasePropsOf, HtmlElementTagName } from '$ixirjs/ui/authoring';
	import { PortalHost } from '$ixirjs/ui/components/portal/instance';
	import { layerOver } from '$ixirjs/ui/components/internal/preset-layer';
	import { SidebarContext } from './bond.svelte';
	import { animateSidebarContent } from './motion.svelte';
	import type { SidebarContentProps } from './types';

	let {
		class: klass = '',
		preset = undefined,
		presetLayer = undefined,
		children = undefined,
		...restProps
	}: SidebarContentProps<E, B> & BasePropsOf<B> = $props();

	const bond = SidebarContext.getOrThrow(
		'<Sidebar.Content /> must be used within a <Sidebar.Root />'
	);
	const id =
		untrack(() => restProps.id as string | undefined) ?? Kernel.id(bond.id, 'sidebar-content');
	const detach = bond.attachPart('content', id);
	$effect(() => detach);

	// Inert iff closed AND collapsed to nothing, measured: a consumer `animate` may collapse to zero
	// as well as the default, and a rail (`animate`, `initial` or `motion`) keeps a visible width.
	// A ResizeObserver sees the size the motion settles on, whatever drove it. The server measures
	// nothing, so until the client does it assumes the default motion's zero width unless the
	// consumer supplied any motion. Opening clears `inert` at once, before the motion starts.
	let collapsed = $state(
		untrack(
			() =>
				restProps.animate === undefined &&
				restProps.initial === undefined &&
				restProps.motion === undefined
		)
	);
	$effect(() => {
		const node = document.getElementById(id);
		if (!node) return;
		const observer = new ResizeObserver(([entry]) => {
			const box = entry!.borderBoxSize?.[0];
			const width = box ? box.inlineSize : entry!.contentRect.width;
			const height = box ? box.blockSize : entry!.contentRect.height;
			// The collapsing axis: a sidebar motion writes `width` (axis x, the default) or `height`
			// inline. The other axis is no signal — a panel whose children are portalled or
			// absolutely placed measures 0 tall while it shows a rail.
			// ponytail: inferred from the inline style; a motion that animates via classes is read as x.
			const axisY = node.style.height !== '' && node.style.width === '';
			collapsed = (axisY ? height : width) === 0;
		});
		observer.observe(node);
		return () => observer.disconnect();
	});

	// Once per change rather than per template pass: `layerOver` allocates a fresh layer each call.
	const contentLayer = $derived(layerOver(bond.props.presets?.content, presetLayer));

	const defaults = {
		animate: animateSidebarContent({ '0': '0px', '1': 'auto' }),
		initial: animateSidebarContent({ '0': '0px', '1': 'auto', duration: 0 })
	};
</script>

<!-- Handed to `PortalHost` — another component — which forwards `presetLayer` and `defaults`.
     The panel carries no `aria-expanded`: that belongs on the control that toggles it
     (`toggleSidebar`). Closed and measured at zero size it is `inert`, so its links leave the tab
     order; a rail that stays visible stays reachable. -->
<PortalHost
	class={['bg-card max-h-screen overflow-visible', '$preset', klass]}
	preset={preset ?? 'sidebar.content'}
	presetLayer={contentLayer}
	{defaults}
	elementId={id}
	id={`${id}-portal`}
	inert={!bond.isOpen && collapsed ? true : undefined}
	{...restProps}
>
	{@render children?.({ sidebar: bond })}
</PortalHost>
