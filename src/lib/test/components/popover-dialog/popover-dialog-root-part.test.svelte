<script lang="ts">
	import { PopoverDialog } from '$ixirjs/ui/components/popover-dialog';
	import { Root } from '$ixirjs/ui/components/root';

	let { dialog = true }: { dialog?: boolean } = $props();
	let root: { getBond(): { partId(part: 'root'): string | undefined } } | undefined = $state();
	export const rootPartId = () => root?.getBond().partId('root');
</script>

<Root>
	<PopoverDialog.Root bind:this={root} open>
		<PopoverDialog.Trigger>Open</PopoverDialog.Trigger>
		{#if dialog}
			<PopoverDialog.Dialog>
				{#snippet children()}
					<PopoverDialog.Content>Body</PopoverDialog.Content>
				{/snippet}
			</PopoverDialog.Dialog>
		{/if}
	</PopoverDialog.Root>
</Root>
