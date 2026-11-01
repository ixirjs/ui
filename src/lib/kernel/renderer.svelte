<script lang="ts">
	import type { Component, Snippet } from 'svelte';

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	type Body = Snippet<[any]> | Snippet;

	let {
		component: Renderer,
		props,
		children = undefined,
		bodyArg = undefined
	}: {
		component: Component;
		props: Record<string | symbol, unknown>;
		children?: Body;
		bodyArg?: unknown;
	} = $props();
</script>

<Renderer {...props} children={fixedChildren} />

{#snippet fixedChildren()}
	{@render children?.(bodyArg)}
{/snippet}
