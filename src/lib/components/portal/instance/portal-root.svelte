<script lang="ts">
	import { untrack } from 'svelte';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { PortalOuterProps } from '$ixirjs/ui/components/portal/types';
	import { PortalsContext } from '$ixirjs/ui/components/portal/registry/bond.svelte';
	import { PortalBond, PortalContext } from './bond.svelte';

	const ID = $props.id();

	let {
		as = undefined,
		base = undefined,
		id,
		factory = undefined,
		children = undefined,
		...restProps
	}: PortalOuterProps = $props();

	const portalsBond = PortalsContext.get();

	const bondProps = {
		get id() {
			return id ?? ID;
		}
	};
	const build = untrack(() => factory);
	const bond = PortalContext.share(build ? build(bondProps) : PortalBond.create(bondProps));

	// Register during init too: SSR and sibling ActivePortal consumers need immediate lookup.
	let registeredId = untrack(() => bond.id);
	let unregister = portalsBond?.registerPortal(registeredId, bond);
	// One effect owns both re-registration and teardown. Its cleanup runs before every re-run as
	// well as on unmount, so a re-run re-registers whenever the cleanup released the entry — an id
	// change drops the old id first.
	$effect(() => {
		const nextId = bond.id;
		if (nextId !== registeredId || !unregister) {
			registeredId = nextId;
			unregister = untrack(() => portalsBond?.registerPortal(nextId, bond));
		}
		return () => {
			unregister?.();
			unregister = undefined;
		};
	});

	export const getBond = () => bond;

	const el = Kernel.element(() => restProps, {
		preset: 'portal',
		class: 'portal-root pointer-events-none absolute inset-0',
		state: bond,
		as: () => as,
		base: () => base,
		attrs: () => ({ id: bond.id })
	});
	const leaf = Kernel.render(el);
</script>

<!--
	Portal surface: an `absolute inset-0` layer rendered in place (not detached to <body>), so it
	scrolls and stacks with the host. `pointer-events-none` lets page clicks through (overlays opt
	back in).
-->
{@render leaf(el, children, { portal: bond })}
