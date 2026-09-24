<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import SelectSelection from './select-selection.svelte';
	import { SelectContext } from './bond.svelte';
	import type { SelectSelection as SelectionRecord, SelectSelectionsProps } from './types';
	import { type Component } from 'svelte';

	const bond = SelectContext.getOrThrow('SelectSelections must be used within a Select');

	let {
		class: klass = '',
		children,
		getSelections = undefined,
		Selection = SelectSelection as unknown as Component,
		...restProps
	}: SelectSelectionsProps = $props();

	// Every PopupBond builds the selection records (Combobox adds its free-text ones to the same
	// list); only the Combobox view publishes the getter, hence the cast. `getSelections` replaces them.
	const selections = $derived(
		getSelections
			? getSelections(bond)
			: (bond as unknown as { allSelections: SelectionRecord[] }).allSelections
	);
	const isMultiple = $derived(bond.props.multiple);

	// Element seam instead of a component boundary; key order matches the previous call exactly.
	const el = Kernel.element(() => restProps, {
		class: 'flex flex-wrap items-center gap-2',
		attrs: () => ({ class: klass as string })
	});
	// Bound once: an identifier callee in `{@render}` compiles to a direct call — no snippet block, no
	// hydration anchor. A part whose props turn rich after init keeps this leaf (trade-off accepted, 2026-08-26).
	const leaf = Kernel.render(el);
</script>

{@render (isMultiple && selections.length
	? multipleSelections
	: children && selections[0]
		? consumerSelection
		: selections[0]
			? singleLabel
			: undefined)?.()}

{#snippet multipleSelections()}
	{@render leaf(el, children ? consumerSelection : selectionChips)}
{/snippet}

{#snippet consumerSelection()}
	{@render children?.({ selections, selection: selections[0] })}
{/snippet}

{#snippet selectionChips()}
	{#each selections as selection (selection.id)}
		<Selection {selection}>
			{selection.label}
		</Selection>
	{/each}
{/snippet}

{#snippet singleLabel()}
	{selections[0]?.label}
{/snippet}
