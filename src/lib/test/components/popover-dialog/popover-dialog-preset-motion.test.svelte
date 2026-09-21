<script lang="ts">
	// A preset that supplies the content's motion, which REPLACES the family's built-in driver. The
	// surface must still be shown: `<dialog>` is `display: none` until it is, and the visibility used
	// to ride on the very driver this preset takes away.
	import { PopoverDialog } from '$ixirjs/ui/components/popover-dialog';
	import { Root } from '$ixirjs/ui/components/root';
	import { setPreset, type Motion } from '$ixirjs/ui/preset';

	let { motion }: { motion: Motion<Element> } = $props();

	setPreset({ 'popover-dialog.content': () => ({ motion }) });
</script>

<Root>
	<PopoverDialog.Root>
		<PopoverDialog.Trigger data-testid="popover-dialog-trigger">Open</PopoverDialog.Trigger>
		<PopoverDialog.Dialog data-testid="popover-dialog-surface">
			{#snippet children()}
				<PopoverDialog.Content data-testid="popover-dialog-content">
					<PopoverDialog.Header>Heading</PopoverDialog.Header>
					<PopoverDialog.CloseButton data-testid="popover-dialog-close" />
				</PopoverDialog.Content>
			{/snippet}
		</PopoverDialog.Dialog>
	</PopoverDialog.Root>
</Root>
