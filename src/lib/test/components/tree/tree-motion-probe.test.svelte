<script lang="ts">
	import { Tree } from '$ixirjs/ui/components/tree';

	let { open = $bindable(false), eager = false }: { open?: boolean; eager?: boolean } = $props();
</script>

<Tree.Root bind:open>
	<Tree.Header>
		<Tree.Indicator data-testid="indicator">▸</Tree.Indicator>
		Node
	</Tree.Header>
	<Tree.Body data-testid="body" {eager}>Body</Tree.Body>
</Tree.Root>
