<script lang="ts">
	import { StackItem, StackRoot, type StackBond } from '$ixirjs/ui/components/stack';

	let { values, onbond }: { values: string[]; onbond?: (bond: StackBond) => void } = $props();
	let root: { getBond(): StackBond } | undefined = $state();
	$effect(() => {
		if (root) onbond?.(root.getBond());
	});
</script>

<StackRoot bind:this={root}>
	{#each values as value (value)}
		<StackItem {value}>{value}</StackItem>
	{/each}
</StackRoot>
