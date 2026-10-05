<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { TabsContext } from './bond.svelte';
	import type { TabsContentProps } from './types';

	const bond = TabsContext.get();

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	let { children = undefined, ...restProps }: TabsContentProps = $props();

	const items = $derived(Array.from(bond?.tabContents ?? []));

	// This part owns no element: its presentation (the `tabs.content` preset, its layer and its
	// own attributes) resolves here and lands on every registered panel.
	const content = Kernel.element(() => restProps, {
		preset: 'tabs.content',
		class: '',
		state: bond,
		layer: () => bond?.props.presets?.content
	});
</script>

<!-- No read of the selected value here: each panel gates its own, so a switch re-renders two
     panels rather than every spread. -->
{#each items as item (item.value)}
	{@render item.render({ ...item.props, ...content.attrs })}
{/each}
