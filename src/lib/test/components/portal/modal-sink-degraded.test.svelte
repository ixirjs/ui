<script lang="ts">
	import { Root } from '$ixirjs/ui/components/root';
	import { Dialog } from '$ixirjs/ui/components/dialog';
	import { Portal } from '$ixirjs/ui/components/portal';
	import { Drawer } from '$ixirjs/ui/components/drawer';
	import { PopoverDialog } from '$ixirjs/ui/components/popover-dialog';
	let {
		open = true,
		sink = false,
		family = 'dialog'
	}: { open?: boolean; sink?: boolean; family?: 'dialog' | 'drawer' | 'popover-dialog' } = $props();

	// The explicit target resolves to a real portal (registered by `<Portal.Outer>`) whose Inner
	// never mounts, so its sink never resolves and the surface can never render. The modal stays
	// open with no root element — the #3 failure class the DEV diagnostic reports.
</script>

<Root>
	<Portal.Outer id="sinkless">
		{@render (sink ? inner : undefined)?.()}
	</Portal.Outer>

	{@render (family === 'drawer' ? drawer : family === 'popover-dialog' ? popoverDialog : dialog)()}
</Root>

{#snippet inner()}
	<Portal.Inner data-testid="late-sink">
		<button data-testid="late-background">Background</button>
	</Portal.Inner>
{/snippet}

{#snippet dialog()}
	<Dialog.Root {open} portal="sinkless" data-testid="dialog">
		<Dialog.Content>Dialog</Dialog.Content>
	</Dialog.Root>
{/snippet}

{#snippet drawer()}
	<Drawer.Root {open} portal="sinkless" data-testid="dialog">
		<Drawer.Body>Drawer</Drawer.Body>
	</Drawer.Root>
{/snippet}

{#snippet popoverDialog()}
	<PopoverDialog.Root {open}>
		<PopoverDialog.Dialog portal="sinkless" data-testid="dialog">
			<PopoverDialog.Content>Popover dialog</PopoverDialog.Content>
		</PopoverDialog.Dialog>
	</PopoverDialog.Root>
{/snippet}
