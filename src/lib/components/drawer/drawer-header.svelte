<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { claimPartId } from '$ixirjs/ui/components/overlay/claim-part-id.svelte';
	import { DrawerContext } from './bond.svelte';
	import type { SlideoverHeaderProps } from './types';

	const props: SlideoverHeaderProps = $props();
	const bond = DrawerContext.getOrThrow('<Drawer.Header /> must be used within a <Drawer.Root />');
	// A repeatable part: two of these under one root would otherwise render the same id.
	// The first keeps the canonical one; the slot is released when this instance goes away.
	const id = claimPartId(bond, () => props.id, 'drawer-header');
	const el = Kernel.element(() => props, {
		preset: 'drawer.header',
		class: '',
		state: bond,
		layer: () => bond.props.presets?.header,
		attrs: () => ({ id })
	});
</script>

<div {...el.attrs}>{@render props.children?.({ drawer: bond })}</div>
