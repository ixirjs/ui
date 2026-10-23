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
	// Picked once, at init: an identifier callee is a direct call, so a node open at mount pays no
	// block for the gate it does not need.
	const content = live ? deferred : nodes;
</script>

<div {...el.attrs}>{@render content()}</div>

{#snippet nodes()}
	{@render children?.({ tree: bond })}
{/snippet}

{#snippet deferred()}
	<!-- `live` exists whenever this snippet is picked. -->
	{@render (live!() ? nodes : undefined)?.()}
{/snippet}
