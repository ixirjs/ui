<script lang="ts">
	import { treeBody, treeBond } from './recipes.svelte';
	import type { TreeBodyProps } from './types';

	let { children = undefined, ...restProps }: TreeBodyProps = $props();
	const bond = treeBond('Body');
	const { el, live } = treeBody(() => restProps, bond);
	// Picked once, at init: an identifier callee is a direct call, so a node open at mount pays no
	// block for the gate it does not need.
	const content = live ? deferred : eager;
</script>

<div {...el.attrs}>{@render content()}</div>

{#snippet eager()}
	{@render children?.({ tree: bond })}
{/snippet}

{#snippet deferred()}
	<!-- `live` exists whenever this snippet is picked. -->
	{@render (live!() ? eager : undefined)?.()}
{/snippet}
