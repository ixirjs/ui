<script lang="ts">
	// A menu whose content mounts only while open, so its items register after the trigger opened it.
	import { Root } from '$ixirjs/ui/components/root';
	import { DropdownMenu } from '$ixirjs/ui/components/dropdown-menu';

	let open = $state(false);
</script>

<Root>
	<DropdownMenu.Root bind:open>
		<DropdownMenu.Trigger data-testid="trigger">Options</DropdownMenu.Trigger>
		{#if open}
			<DropdownMenu.Content>
				<DropdownMenu.Item data-testid="edit">Edit</DropdownMenu.Item>
				<DropdownMenu.Item data-testid="copy">Copy</DropdownMenu.Item>
				<DropdownMenu.Item data-testid="delete">Delete</DropdownMenu.Item>
			</DropdownMenu.Content>
		{/if}
	</DropdownMenu.Root>
</Root>
