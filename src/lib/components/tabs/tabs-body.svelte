<script lang="ts">
	import { Stack } from '$ixirjs/ui/components/stack';
	import { layerOver } from '$ixirjs/ui/components/internal/preset-layer';
	import { TabsContext } from './bond.svelte';
	import type { TabsBodyProps } from './types';

	let {
		class: klass = '',
		as = 'div',
		preset = undefined,
		presetLayer = undefined,
		children,
		...restProps
	}: TabsBodyProps = $props();
	const bond = TabsContext.getOrThrow('<Tabs.Body /> must be used within a <Tabs.Root />');
	// Stack.Root takes ONE `presetLayer`: the family slot with the consumer's layered on top.
	const layer = $derived(layerOver(bond.props.presets?.body, presetLayer));
</script>

<!-- A Stack of the registered panels. The tabs body preset resolves on the Stack's element in
     place of `stack.root`. No `value`: inactive panels are hidden, so stacking order buys nothing,
     and reordering renumbered every panel's z-index — re-rendering all n on each switch. -->
<Stack.Root
	{as}
	preset={preset ?? 'tabs.body'}
	presetLayer={layer}
	class={['tabs-body relative flex-1 flex flex-col', klass]}
	id={bond.bodyId}
	role="group"
	{...restProps}
>
	{@render children?.({ tabs: bond })}
</Stack.Root>
