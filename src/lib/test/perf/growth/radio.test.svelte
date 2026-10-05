<script lang="ts">
	// One group, n radios — every radio reads the group's tab stop.
	import { Radio, RadioGroup } from '$ixirjs/ui/components/radio';

	let { n = 100 }: { n?: number } = $props();
</script>

<RadioGroup aria-label="Growth">
	{#each { length: n } as _, i (i)}
		<Radio value={String(i)}>Option {i}</Radio>
	{/each}
</RadioGroup>
