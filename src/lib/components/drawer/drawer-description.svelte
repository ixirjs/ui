<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { claimPartId } from '$ixirjs/ui/components/overlay/claim-part-id.svelte';
	import { DrawerContext } from './bond.svelte';
	import type { SlideoverDescriptionProps } from './types';

	const props: SlideoverDescriptionProps = $props();
	const bond = DrawerContext.getOrThrow(
		'<Drawer.Description /> must be used within a <Drawer.Root />'
	);
	// Announced at init so the root's `aria-describedby` resolves without a registry.
	// A repeatable part: two of these under one root would otherwise render the same id.
	// The first keeps the canonical one; the slot is released when this instance goes away.
	const id = claimPartId(bond, () => props.id, 'drawer-description');
	const detach = bond.attachPart('description', id);
	$effect(() => detach);
	const el = Kernel.element(() => props, {
		preset: 'drawer.description',
		class: '',
		state: bond,
		layer: () => bond.props.presets?.description,
		attrs: () => ({ id })
	});
</script>

<p {...el.attrs}>{@render props.children?.({ drawer: bond })}</p>
