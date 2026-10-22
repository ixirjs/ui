<script lang="ts">
	// Fusion's Tree cases: nested nodes (each its own unit, rendered from the call site inside its
	// parent's body), open and closed nodes, a leaf with no body, a disabled node, a default and a
	// retagged indicator, a component in a body (a call-site snippet that reads the node context),
	// and a node fusion refuses (`bind:open`).
	import { Tree } from '$ixirjs/ui/components/tree';
	import { Button } from '$ixirjs/ui/components/button';

	let { open = true }: { open?: boolean } = $props();
	const items = ['a', 'b', 'c'];
	let bound = $state(false);
</script>

<Tree.Root {open} class="tree-root">
	<Tree.Header>Root<Tree.Indicator /></Tree.Header>
	<Tree.Body>
		{#each items as item, i (item)}
			<Tree.Root open={i === 1} disabled={i === 2}>
				<Tree.Header>Node {item}<Tree.Indicator as="span">›</Tree.Indicator></Tree.Header>
				<Tree.Body>
					<Tree.Root>
						<Tree.Header>Leaf {item}</Tree.Header>
					</Tree.Root>
					<Button>go</Button>
				</Tree.Body>
			</Tree.Root>
		{/each}
		<Tree.Root bind:open={bound}>
			<Tree.Header>Refused</Tree.Header>
			<Tree.Body>Bound {bound}</Tree.Body>
		</Tree.Root>
	</Tree.Body>
</Tree.Root>
