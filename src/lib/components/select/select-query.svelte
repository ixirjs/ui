<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { layerOver } from '$ixirjs/ui/components/internal/preset-layer';
	import type { PresetKey } from '$ixirjs/ui/preset';
	import { Input } from '$ixirjs/ui/components/input';
	import { SelectContext } from './bond.svelte';
	import {
		attachQuery,
		editableComboboxAttrs
	} from '$ixirjs/ui/components/dropdown-menu/query.svelte';
	import type { InputControlProps } from '$ixirjs/ui/components/input';
	import type { SelectQueryProps } from './types';

	const bond = SelectContext.getOrThrow('SelectQuery must be used within a Select');

	let {
		value = $bindable(),
		class: klass = '',
		preset = undefined,
		presetLayer = undefined,
		...restProps
	}: SelectQueryProps = $props();

	const id = Kernel.id(bond.id, `${bond.name}-query`);
	// This input is the combobox, so the trigger stops being one (see `dropdown-menu/query.svelte`).
	const release = attachQuery(bond);
	$effect(() => release);

	// The combobox a11y `inputCapability` projected onto the `'input'`/`'query'` role, written
	// literally. The control's text IS the bond's `query`: typing filters the items, Escape
	// (`onEscape` → clear-then-close) empties it.
	const inputAttrs = $derived(editableComboboxAttrs(bond, id));
</script>

<Input.Control
	bind:value={
		() => bond.props.query ?? '',
		(v) => {
			bond.props.query = v;
			value = v;
		}
	}
	class={['inline-flex h-auto w-auto flex-1 py-1', '$preset', klass]}
	preset={preset ?? (`${bond.name}.query` as PresetKey)}
	presetLayer={layerOver(bond.props.presets?.query, presetLayer)}
	{...inputAttrs}
	{...restProps as unknown as InputControlProps}
/>
