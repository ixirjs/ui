<script lang="ts">
	import { untrack } from 'svelte';
	import { setPreset } from '$ixirjs/ui/preset';
	import { defaultPreset } from '$ixirjs/ui/preset/default';
	import { PopupBond } from '$ixirjs/ui/components/overlay/popup/bond.svelte';
	import { SelectContext, type SelectStateProps } from '$ixirjs/ui/components/select/bond.svelte';
	import { isSelectBond } from '$ixirjs/ui/components/overlay/popup/types';
	import { ComboboxContext } from '$ixirjs/ui/components/combobox/bond.svelte';
	import { DropdownMenuContext } from '$ixirjs/ui/components/dropdown-menu/bond.svelte';
	import SelectItem from '$ixirjs/ui/components/select/item/select-item.svelte';
	import ComboboxItem from '$ixirjs/ui/components/combobox/combobox-item.svelte';
	import MenuItem from '$ixirjs/ui/components/dropdown-menu/item/dropdown-menu-item.svelte';

	let {
		family,
		n = 100,
		reactiveTheme = false
	}: {
		family: 'select' | 'combobox' | 'dropdown-menu';
		n?: number;
		reactiveTheme?: boolean;
	} = $props();
	let values = $state<string[]>([]);
	const bondProps: SelectStateProps = {
		id: 'popup-updates',
		open: true,
		multiple: false,
		placements: [],
		placement: undefined,
		offset: 0,
		position: 'absolute',
		get values() {
			return values;
		},
		set values(next: string[]) {
			values = next;
		},
		labels: [] as string[],
		label: ''
	};
	const bond = (() => {
		if (family === 'dropdown-menu')
			return DropdownMenuContext.share(PopupBond.mount(family, bondProps));
		if (family === 'combobox') return ComboboxContext.share(PopupBond.mount(family, bondProps));
		return SelectContext.share(PopupBond.mount('select', bondProps));
	})();
	const key = untrack(() => `${family}.item` as const);
	setPreset({
		...defaultPreset,
		...(untrack(() => reactiveTheme)
			? {
					[key]: () => ({ class: bond.roving.activeId === '1' ? 'theme-after' : 'theme-before' })
				}
			: {})
	});
	export const highlight = (value: string) => bond.roving.goto(value);
	export const choose = (value: string) => {
		if (isSelectBond(bond)) bond.select([value]);
	};
</script>

{#each { length: n } as _, i (i)}
	{@render (family === 'dropdown-menu' ? menu : family === 'combobox' ? combo : select)(String(i))}
{/each}

{#snippet menu(value: string)}
	<MenuItem id={value}>{value}</MenuItem>
{/snippet}
{#snippet combo(value: string)}
	<ComboboxItem {value}>{value}</ComboboxItem>
{/snippet}
{#snippet select(value: string)}
	<SelectItem {value}>{value}</SelectItem>
{/snippet}
