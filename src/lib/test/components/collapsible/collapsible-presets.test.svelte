<script lang="ts">
	import { Collapsible, type CollapsiblePresets } from '$ixirjs/ui/components/collapsible';

	let { presets }: { presets: CollapsiblePresets } = $props();
</script>

<Collapsible.Root open {presets}>
	<Collapsible.Header>Toggle <Collapsible.Indicator /></Collapsible.Header>
	<Collapsible.Body>Body</Collapsible.Body>
</Collapsible.Root>
