<script lang="ts">
	// Select shapes the round-3 fixes pin: a query inside the content, a query inside the trigger,
	// and a `null` option value.
	import { Root } from '$ixirjs/ui/components/root';
	import { Select } from '$ixirjs/ui/components/select';

	let { variant }: { variant: 'content-query' | 'trigger-query' | 'null-value' } = $props();

	let value = $state<string | null | undefined>(null);
</script>

<Root>
	<button data-testid="before">Before</button>
	{#if variant === 'content-query'}
		<Select.Root>
			<Select.Trigger data-testid="trigger">Pick</Select.Trigger>
			<Select.Content>
				<Select.Query data-testid="query" />
				<Select.Item value="a">Alpha</Select.Item>
			</Select.Content>
		</Select.Root>
	{:else if variant === 'trigger-query'}
		<Select.Root>
			<Select.Trigger data-testid="trigger">
				<Select.Query data-testid="query" />
			</Select.Trigger>
			<Select.Content>
				<Select.Item value="a">Alpha</Select.Item>
			</Select.Content>
		</Select.Root>
	{:else}
		<Select.Root bind:value open={true}>
			<Select.Trigger data-testid="trigger">Pick</Select.Trigger>
			<Select.Content>
				<Select.Item value={null as unknown as string} data-testid="none">None</Select.Item>
				<Select.Item value="a" data-testid="a">Alpha</Select.Item>
			</Select.Content>
		</Select.Root>
	{/if}
</Root>
