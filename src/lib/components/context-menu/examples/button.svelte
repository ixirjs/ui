<script lang="ts">
	import { ContextMenu } from '@ixirjs/ui/components/context-menu';
	import { Button } from '@ixirjs/ui/components/button';
</script>

<ContextMenu.Root>
	<ContextMenu.Trigger base={Button} variant="secondary">Right-click button</ContextMenu.Trigger>
	<ContextMenu.Content
		preset="context-menu.content"
		class="min-w-44 rounded-lg border bg-popover shadow-md p-0"
	>
		<ContextMenu.Item preset="context-menu.item" class="border-none">Open</ContextMenu.Item>
		<ContextMenu.Item preset="context-menu.item" class="border-none">Rename</ContextMenu.Item>
	</ContextMenu.Content>
</ContextMenu.Root>
