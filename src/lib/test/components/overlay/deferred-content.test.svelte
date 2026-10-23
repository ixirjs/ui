<script lang="ts">
	// A dialog and a drawer, both closed by default, each with content that marks itself built.
	import { Root } from '$ixirjs/ui/components/root';
	import { Dialog } from '$ixirjs/ui/components/dialog';
	import { Drawer } from '$ixirjs/ui/components/drawer';

	let {
		dialog = false,
		drawer = false,
		eager = false,
		dialogId = undefined
	}: { dialog?: boolean; drawer?: boolean; eager?: boolean; dialogId?: string } = $props();
</script>

<Root>
	<Dialog.Root open={dialog}>
		<!-- Spread, so an absent id stays absent rather than an explicit `undefined`. -->
		<Dialog.Content {eager} {...dialogId ? { id: dialogId } : {}}>
			<Dialog.Title>Title</Dialog.Title>
			<button data-testid="dialog-inside">inside</button>
		</Dialog.Content>
	</Dialog.Root>
	<Drawer.Root open={drawer}>
		<Drawer.Content {eager}>
			<button data-testid="drawer-inside">inside</button>
		</Drawer.Content>
	</Drawer.Root>
</Root>
