<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { claimPartId } from '$ixirjs/ui/components/overlay/claim-part-id.svelte';
	import { DrawerContext } from './bond.svelte';
	import type { SlideoverTitleProps } from './types';

	const props: SlideoverTitleProps = $props();
	const bond = DrawerContext.getOrThrow('<Drawer.Title /> must be used within a <Drawer.Root />');
	// Announced at init so the root's `aria-labelledby` resolves without a registry.
	// A repeatable part: two of these under one root would otherwise render the same id.
	// The first keeps the canonical one; the slot is released when this instance goes away.
	const id = claimPartId(bond, () => props.id, 'drawer-title');
	const detach = bond.attachPart('title', id);
	$effect(() => detach);
	const el = Kernel.element(() => props, {
		preset: 'drawer.title',
		class: '',
		state: bond,
		layer: () => bond.props.presets?.title,
		attrs: () => ({ id, role: 'heading', 'aria-level': 2 })
	});
</script>

<h3 {...el.attrs}>{@render props.children?.({ drawer: bond })}</h3>
