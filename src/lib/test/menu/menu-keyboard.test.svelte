<script lang="ts">
	// The APG keyboard models, in a real `<Root>` so Content portals as it does in an app.
	import { Root } from '$ixirjs/ui/components/root';
	import { DropdownMenu } from '$ixirjs/ui/components/dropdown-menu';
	import { ContextMenu } from '$ixirjs/ui/components/context-menu';
	import { Select } from '$ixirjs/ui/components/select';
	import { Tooltip } from '$ixirjs/ui/components/tooltip';

	let {
		kind,
		onclick = () => undefined
	}: {
		kind: 'dropdown-menu' | 'context-menu' | 'select' | 'tooltip';
		onclick?: (event: MouseEvent) => void;
	} = $props();

	let value = $state<string>();
</script>

<Root>
	<button data-testid="before">Before</button>
	{#if kind === 'dropdown-menu'}
		<DropdownMenu.Root>
			<DropdownMenu.Trigger data-testid="trigger">Options</DropdownMenu.Trigger>
			<DropdownMenu.Content>
				<DropdownMenu.Item data-testid="edit" {onclick}>Edit</DropdownMenu.Item>
				<DropdownMenu.Item data-testid="copy">Copy</DropdownMenu.Item>
				<DropdownMenu.Item data-testid="delete">Delete</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	{:else if kind === 'context-menu'}
		<ContextMenu.Root>
			<ContextMenu.Trigger data-testid="trigger">Right click</ContextMenu.Trigger>
			<ContextMenu.Content>
				<ContextMenu.Item data-testid="edit" {onclick}>Cut</ContextMenu.Item>
				<ContextMenu.Item data-testid="copy">Copy</ContextMenu.Item>
			</ContextMenu.Content>
		</ContextMenu.Root>
	{:else if kind === 'select'}
		<Select.Root bind:value>
			<Select.Trigger data-testid="trigger">Pick</Select.Trigger>
			<Select.Content>
				<Select.Item value="a" data-testid="a">Alpha</Select.Item>
				<Select.Item value="b" data-testid="b">Beta</Select.Item>
			</Select.Content>
		</Select.Root>
		<output data-testid="value">{value ?? ''}</output>
	{:else}
		<Tooltip.Root>
			<Tooltip.Trigger data-testid="trigger">Hover</Tooltip.Trigger>
			<Tooltip.Content data-testid="content">Explanatory text</Tooltip.Content>
		</Tooltip.Root>
	{/if}
	<button data-testid="after">After</button>
</Root>
