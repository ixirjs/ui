<script lang="ts">
	import { Tab, Tabs } from '$ixirjs/ui/components/tabs';

	let { n = 100 }: { n?: number } = $props();
</script>

<!-- Tabs.Body/Tabs.Content render every registered panel as a `Stack.Item` under one
     `Stack.Root`, so this also puts n children under the Stack's Bond. -->
<Tabs.Root value="0">
	<Tabs.Header>
		{#each { length: n } as _, i (i)}
			<Tab.Root value={String(i)}>
				<Tab.Header>Tab {i}</Tab.Header>
				<Tab.Body>Panel {i}</Tab.Body>
			</Tab.Root>
		{/each}
	</Tabs.Header>
	<Tabs.Body>
		<Tabs.Content />
	</Tabs.Body>
</Tabs.Root>
