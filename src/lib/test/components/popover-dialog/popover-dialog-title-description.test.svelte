<script lang="ts">
	import { PopoverDialog } from '$ixirjs/ui/components/popover-dialog';
	import { Root } from '$ixirjs/ui/components/root';
</script>

<Root>
	<PopoverDialog.Root open={true}>
		<PopoverDialog.Dialog>
			{#snippet children()}
				<PopoverDialog.Content data-testid="content">
					<PopoverDialog.Header>
						<PopoverDialog.Title data-testid="title">Rename file</PopoverDialog.Title>
						<PopoverDialog.Description data-testid="description"
							>Pick a new name.</PopoverDialog.Description
						>
					</PopoverDialog.Header>
				</PopoverDialog.Content>
			{/snippet}
		</PopoverDialog.Dialog>
	</PopoverDialog.Root>
</Root>
