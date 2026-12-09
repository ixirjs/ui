<script lang="ts">
	import { Tab, Tabs } from '$ixirjs/ui/components/tabs';

	// `value` names no tab, so nothing is selected; `zero` is disabled, so `one` must take the stop.
	let {
		value = 'none',
		dir = 'ltr',
		zeroDisabled = true
	}: { value?: string; dir?: 'ltr' | 'rtl'; zeroDisabled?: boolean } = $props();
	const values = $derived([
		{ value: 'zero', disabled: zeroDisabled },
		{ value: 'one', disabled: false },
		{ value: 'two', disabled: false }
	]);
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
