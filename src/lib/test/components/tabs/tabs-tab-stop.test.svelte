<script lang="ts">
	import { Tab, Tabs } from '$ixirjs/ui/components/tabs';

	// `value` names no tab, so nothing is selected; `zero` is disabled, so `one` must take the stop.
	let { value = 'none', dir = 'ltr' }: { value?: string; dir?: 'ltr' | 'rtl' } = $props();
	const values = [
		{ value: 'zero', disabled: true },
		{ value: 'one', disabled: false },
		{ value: 'two', disabled: false }
	];
</script>

<div {dir}>
	<Tabs.Root {value}>
		<Tabs.Header>
			{#each values as tab (tab.value)}
				<Tab.Root value={tab.value} disabled={tab.disabled}>
					<Tab.Header>{tab.value}</Tab.Header>
				</Tab.Root>
			{/each}
		</Tabs.Header>
	</Tabs.Root>
</div>
