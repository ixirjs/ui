<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { PresetLike } from '$ixirjs/ui/preset';
	import PortalOuter from '$ixirjs/ui/components/portal/instance/portal-root.svelte';
	import PortalInner from '$ixirjs/ui/components/portal/instance/portal-inner.svelte';
	import ActivePortal from '$ixirjs/ui/components/portal/mounting/active-portal.svelte';
	const ID = $props.id();

	let {
		id: idProp = undefined,
		elementId = undefined,
		base = undefined,
		children,
		...restProps
	}: {
		id?: string;
		elementId?: string;
		base?: unknown;
		children?: Snippet;
		[key: string]: unknown;
	} = $props();

	// `id` names the PORTAL this host opens (`Root` names its own `root.l0`), never the wrapper
	// element — `Portal.Outer` renders an element carrying it. A part that must address its own
	// element by id passes `elementId` as well.
	const id = $derived(idProp ?? `portal-host.${ID}`);

	// Infra surface with no preset slot — the layer arrives with the outer part's props packet.
	// `presetLayer`/`defaults` arrive from a part that hands this host its props packet
	// (Dialog.Content); they are the layer and the motion of that part's element. Kernel reads
	// `motion` and `defaults` from the props itself, each at its own priority.
	const el = Kernel.element(() => restProps, {
		class: 'relative',
		base: () => base,
		layer: () => restProps.presetLayer as PresetLike | undefined,
		attrs: () => (elementId ? { id: elementId, 'data-host-id': id } : { 'data-host-id': id }),
		// A hosted surface hides by attribute rather than unmounting, so an `exit` resolved onto it
		// would never fire. DEV warns instead of letting it look like a broken close animation.
		persistent: true
	});
	const leaf = Kernel.render(el);
</script>

<!-- Host wrapper, captured by Portal.Outer as the container whose rect Portal.Inner tracks (anchor
     frame for nested overlays); `relative` keeps it a positioned box for in-flow content. -->
{@render leaf(el, hostBody)}

{#snippet hostBody()}
	<!-- In-place portal surface; captures this host as its container so nested overlays clip softly to it. -->
	<!-- Imported directly: `<Portal.Outer>` is a member expression, compiled as a dynamic component. -->
	<PortalOuter {id}>
		<PortalInner />
	</PortalOuter>

	<ActivePortal portal={id}>
		{@render children?.()}
	</ActivePortal>
{/snippet}
