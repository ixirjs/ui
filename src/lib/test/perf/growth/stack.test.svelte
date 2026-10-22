<script lang="ts">
	import { StackRoot, StackItem } from '$ixirjs/ui/components/stack';
	let { n = 100 }: { n?: number } = $props();
</script>

<StackRoot>
	{#each { length: n } as _, i (i)}
		<StackItem value={String(i)}>{i}</StackItem>
	{/each}
</StackRoot>
