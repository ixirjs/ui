<script lang="ts">
	import { untrack } from 'svelte';
	import { collapsibleBody, collapsibleBond } from './recipes.svelte';
	import type { CollapsibleBodyProps } from './types';

	let { children = undefined, eager = false, ...restProps }: CollapsibleBodyProps = $props();
	const bond = collapsibleBond('Body');
	// `eager` builds the content at mount, for server-rendered content or a read before it opens.
	const { el, live } = collapsibleBody(
		() => restProps,
		bond,
		untrack(() => eager)
	);
</script>

<div {...el.attrs}>{@render (live() ? content : undefined)?.()}</div>

{#snippet content()}
	{@render children?.({ collapsible: bond })}
{/snippet}
