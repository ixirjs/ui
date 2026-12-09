<script lang="ts">
	import { untrack } from 'svelte';
	import { tabRoot } from './recipes.svelte';
	import type { TabRootProps } from '$ixirjs/ui/components/tabs/types';

	const ID = $props.id();

	let {
		value,
		disabled = false,
		data = undefined,
		factory = undefined,
		presets = undefined,
		children
	}: TabRootProps = $props();

	// `factory` is read once, at init, by design.
	const { bond, el, leaf, args } = tabRoot(ID, {
		value: () => value,
		disabled: () => disabled,
		data: () => data,
		presets: () => presets,
		factory: untrack(() => factory)
	});
	// Only this tab reads its own `disabled`; the Bond re-derives the one fallback cell.
	$effect(() => {
		void disabled;
		bond.tabs?.refreshTabStop?.();
	});
	export const getBond = () => bond;
</script>

{@render leaf(el, children, args)}
