<script lang="ts">
	import { Root } from '$ixirjs/ui/components/root';
	import { PortalSurface } from '$ixirjs/ui/components/portal';
	import type { OverlayLike } from '$ixirjs/ui/components/overlay/model.svelte';

	// Disposal is driven by the spec through `rerender`; `open` stays true after it, because a
	// disposed PopupBond keeps reporting its last open state — exactly the phantom elevation a
	// surface must not retain.
	let { disposed = false }: { disposed?: boolean } = $props();
	let open = $state(true);

	// One owner object for the surface's whole life: `rerender` only flips `isDisposed`, so the
	// rank retention can only drop because the owner reports disposed.
	const owner: OverlayLike = {
		get isOpen() {
			return open;
		},
		get isDisabled() {
			return false;
		},
		get isDisposed() {
			return disposed;
		},
		open: () => {
			open = true;
		},
		close: () => {
			open = false;
		},
		toggle: () => {
			open = !open;
		}
	};
</script>

<Root>
	<PortalSurface {owner} band="ambient" class="liveness-surface">Panel</PortalSurface>
</Root>
