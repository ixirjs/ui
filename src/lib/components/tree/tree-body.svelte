<script lang="ts">
	import { untrack } from 'svelte';
	import { treeBody, treeBond } from './recipes.svelte';
	import type { TreeBodyProps } from './types';

	let { children = undefined, eager = false, ...restProps }: TreeBodyProps = $props();
	const bond = treeBond('Body');
	const { el, live } = treeBody(
		() => restProps,
		bond,
		untrack(() => eager)
	);
	// One dispatch for both paths, straight from the div: `children` is a prop, so rendering it is a
	// snippet block either way, and a wrapper snippet between it and the div re-inserted the whole
	// subtree below on every level's mount, which Blink walks node by node (`tree-depth`). A node
	// open at mount has no gate (`live` undefined); a closed one renders from its first open on.
</script>

<div {...el.attrs}>{@render (!live || live() ? children : undefined)?.({ tree: bond })}</div>
