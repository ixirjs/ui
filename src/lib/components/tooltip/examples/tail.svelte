<script lang="ts">
	import { Tooltip } from '@ixirjs/ui/components/tooltip';
	import { Button } from '@ixirjs/ui/components/button';
</script>

<div class="flex items-center justify-center p-8">
	<Tooltip.Root offset={0}>
		<Tooltip.Trigger base={Button} variant="outline">With Tail</Tooltip.Trigger>
		<Tooltip.Content
			class="border-border bg-popover text-popover-foreground z-50 rounded-md border px-3 py-1.5 text-sm shadow-md"
		>
			<Tooltip.Tail class="fill-popover" />
			Tooltip with tail
		</Tooltip.Content>
	</Tooltip.Root>
</div>
