<script lang="ts">
	import { Collapsible } from '$ixirjs/ui/components/collapsible';
	import type { CollapsibleRootProps } from '$ixirjs/ui/components/collapsible';

	let { presets = undefined }: { presets?: CollapsibleRootProps['presets'] } = $props();
</script>

<Collapsible.Root {presets} open>
	<Collapsible.Body data-testid="body">Body</Collapsible.Body>
</Collapsible.Root>
