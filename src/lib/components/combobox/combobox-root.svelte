<script lang="ts">
	import { PopupBond } from '$ixirjs/ui/components/overlay/popup/bond.svelte';
	import { useMenuRoot } from '$ixirjs/ui/components/dropdown-menu/bond.svelte';
	import { SelectContext } from '$ixirjs/ui/components/select/bond.svelte';
	import { selectionRootProps } from '$ixirjs/ui/components/select/root-props';
	import { ComboboxContext } from './bond.svelte';
	import type { ComboboxRootProps } from './types';

	const ID = $props.id();

	// Everything but the bindables and `children` stays on the live rest proxy; the defaults are
	// applied where it is read (`selectionRootProps`, shared with Select).
	let {
		open = $bindable(false),
		value = $bindable(),
		values = $bindable(),
		label = $bindable(),
		labels = $bindable(),
		query = $bindable(''),
		children = undefined,
		onopenchange = undefined,
		...input
	}: ComboboxRootProps = $props();

	const bondProps = selectionRootProps(
		ID,
		() => input,
		{
			get open() {
				return open;
			},
			get value() {
				return value;
			},
			set value(next) {
				value = next;
			},
			get values() {
				return values;
			},
			set values(next) {
				values = next;
			},
			get label() {
				return label;
			},
			set label(next) {
				label = next;
			},
			get labels() {
				return labels;
			},
			set labels(next) {
				labels = next;
			},
			get query() {
				return query;
			},
			set query(next) {
				query = next;
			}
		},
		() => bond
	);

	const bond = PopupBond.mount('combobox', bondProps);
	useMenuRoot(bond);
	SelectContext.share(bond);
	ComboboxContext.share(bond);
	bond.bindCommit((next, context) => {
		open = next;
		onopenchange?.(next, context);
	});

	export const getBond = () => bond;
</script>

{@render children?.({ combobox: bond })}
