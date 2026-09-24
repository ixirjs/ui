<script lang="ts">
	import { Root } from '$ixirjs/ui/components/root';
	import { Dialog } from '$ixirjs/ui/components/dialog';
	import { Drawer } from '$ixirjs/ui/components/drawer';
	import { Portal } from '$ixirjs/ui/components/portal';

	// Open-at-mount dialog and drawer through the full registry path: `<Root>` publishes
	// `<Portals>` (root.l0) plus these registered `host` portals, and each modal targets one by
	// string id. The surfaces render only once their host's sink has resolved — one flush after the
	// host mounts — so the modal effects (inert siblings, `<dialog>.show()`) must land on that later
	// flush rather than being stranded by the sink gating.
</script>

<Root>
	<Portal.Outer id="dialog-host">
		<Portal.Inner data-testid="dialog-sink">
			<div data-testid="dialog-background">page background</div>
		</Portal.Inner>
	</Portal.Outer>
	<Portal.Outer id="drawer-host">
		<Portal.Inner data-testid="drawer-sink">
			<div data-testid="drawer-background">page background</div>
		</Portal.Inner>
	</Portal.Outer>

	<Dialog.Root open={true} portal="dialog-host" data-testid="dialog">
		<Dialog.Content>
			<Dialog.Title>Open dialog</Dialog.Title>
			<button data-testid="dialog-inside">inside</button>
		</Dialog.Content>
	</Dialog.Root>

	<Drawer.Root open={true} portal="drawer-host" data-testid="drawer">
		<Drawer.Body>
			<button data-testid="drawer-inside">inside</button>
		</Drawer.Body>
	</Drawer.Root>
</Root>
