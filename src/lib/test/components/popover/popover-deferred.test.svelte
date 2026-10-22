<script lang="ts" module>
	import type { PopoverBond } from '$ixirjs/ui/components/popover/bond.svelte';

	export let capturedBond: PopoverBond | undefined;
</script>

<script lang="ts">
	// A popover that starts closed: its surface is deferred until the first open.
	import { Root } from '$ixirjs/ui/components/root';
	import { Popover } from '$ixirjs/ui/components/popover';

	function capture(bond: PopoverBond | undefined): string {
		capturedBond = bond;
		return '';
	}
</script>

<Root>
	<Popover.Root>
		{#snippet children({ popover }: { popover: PopoverBond | undefined })}
			{capture(popover)}
			<Popover.Trigger>Open</Popover.Trigger>
			<Popover.Content>Panel</Popover.Content>
		{/snippet}
	</Popover.Root>
</Root>
