<script lang="ts">
	import { Root } from '$ixirjs/ui/components/root';
	import { Popover } from '$ixirjs/ui/components/popover';

	let open = $state(true);
</script>

<Root>
	<input id="outside-input" />
	<Popover.Root bind:open>
		<Popover.Trigger id="popover-trigger">Trigger</Popover.Trigger>
		<Popover.Content>Content</Popover.Content>
	</Popover.Root>
</Root>
