<script lang="ts">
	// A closed node whose body reads data that exists only once it opens: unfused, a closed body
	// never evaluates it, so fused must not either — on the server above all, where a generated
	// component's props are evaluated at the call.
	import { Tree } from '$ixirjs/ui/components/tree';

	let { open = false, detail = undefined }: { open?: boolean; detail?: { name: string } } =
		$props();
</script>

<Tree.Root {open}>
	<Tree.Header>Node</Tree.Header>
	<Tree.Body><span>{detail!.name}</span> static</Tree.Body>
</Tree.Root>
