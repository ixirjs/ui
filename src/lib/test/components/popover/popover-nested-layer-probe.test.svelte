<script lang="ts">
	import { Root } from '$ixirjs/ui/components/root';
	import { Popover } from '$ixirjs/ui/components/popover';

	// The surface uses its owning portal's positioned band plus its open rank.
</script>

<Root>
	<Popover.Root open={true}>
		<Popover.Trigger>Open</Popover.Trigger>
		<Popover.Content>Panel</Popover.Content>
	</Popover.Root>
</Root>
