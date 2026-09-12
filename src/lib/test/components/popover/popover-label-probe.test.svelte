<script lang="ts">
	import { Root } from '$ixirjs/ui/components/root';
	import { Popover } from '$ixirjs/ui/components/popover';

	let { onopenchange = undefined }: { onopenchange?: (open: boolean) => void } = $props();
	let open = $state(true);
</script>

<Root>
	<Popover.Root bind:open {onopenchange}>
		<label for="popover-trigger">Choose an option</label>
		<Popover.Trigger id="popover-trigger">Trigger</Popover.Trigger>
		<Popover.Content>Content</Popover.Content>
	</Popover.Root>
</Root>
