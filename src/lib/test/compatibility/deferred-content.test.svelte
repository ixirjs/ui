<script lang="ts">
	// Closed instances build their content on first open, so the server renders them without it.
	// Strict hydration (`recover: false`) fails on any mismatch with that markup; the rehearsal
	// then opens each one and expects its content built.
	import { Collapsible, Dialog, Root, Tree } from '@ixirjs/ui';

	let dialogOpen = $state(false);
</script>

<Root>
	<Tree.Root>
		<Tree.Header data-testid="deferred-tree">Folder</Tree.Header>
		<Tree.Body><span data-testid="deferred-tree-child">Child</span></Tree.Body>
	</Tree.Root>
	<Collapsible.Root>
		<Collapsible.Header data-testid="deferred-collapsible">More</Collapsible.Header>
		<Collapsible.Body
			><span data-testid="deferred-collapsible-child">Details</span></Collapsible.Body
		>
	</Collapsible.Root>
	<button data-testid="deferred-dialog" onclick={() => (dialogOpen = true)}>Open</button>
	<Dialog.Root bind:open={dialogOpen}>
		<Dialog.Content>
			<Dialog.Title>Deferred</Dialog.Title>
			<span data-testid="deferred-dialog-child">Body</span>
		</Dialog.Content>
	</Dialog.Root>
</Root>
