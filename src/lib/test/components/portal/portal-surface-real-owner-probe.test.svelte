<script lang="ts">
	import { Root } from '$ixirjs/ui/components/root';
	import { PortalSurface } from '$ixirjs/ui/components/portal';
	import type { OverlayLike } from '$ixirjs/ui/components/overlay/model.svelte';

	// Renders a surface owned by a caller-provided bond (a real PopupBond in the
	// portal-surface spec), so disposal flows through the bond's own reactive state.
	let { owner }: { owner: OverlayLike } = $props();
</script>

<Root>
	<PortalSurface {owner} band="ambient" class="real-owner-surface">Panel</PortalSurface>
</Root>
