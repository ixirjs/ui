<script lang="ts" generics="T, Option = unknown">
	import { PopupBond } from '$ixirjs/ui/components/overlay/popup/bond.svelte';
	import { useMenuRoot } from '$ixirjs/ui/components/dropdown-menu/bond.svelte';
	import { SelectContext } from './bond.svelte';
	import { selectionRootProps } from './root-props';
	import type { SelectRootProps } from './types';

	const ID = $props.id();

	// Everything but the bindables and `children` stays on the live rest proxy; the defaults are
	// applied where it is read (`selectionRootProps`).
	let {
		open = $bindable(false),
		value = $bindable(),
		values = $bindable(),
		labels = $bindable(),
		label = $bindable(),
		query = $bindable(''),
		children = undefined,
		onopenchange = undefined,
		...input
	}: SelectRootProps<T, Option> = $props();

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
				value = next as T;
			},
			get values() {
				return values;
			},
			set values(next) {
				values = next as T[];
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
		() => bond,
		// A `null` option value is a real selection here, as it always was for Select.
		{ nullIsValue: true }
	);

	const bond = PopupBond.mount('select', bondProps);
	useMenuRoot(bond);
	SelectContext.share(bond);
	bond.bindCommit((next, context) => {
		open = next;
		onopenchange?.(next, context);
	});

	export const getBond = () => bond;
</script>

{@render children?.({ select: bond })}
