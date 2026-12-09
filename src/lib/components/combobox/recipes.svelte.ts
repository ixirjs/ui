/**
 * Combobox's item as a plain function — the ONE definition of what `Combobox.Item` does at init. The
 * part calls it and renders the result; the `ixir()` Vite plugin's fusion calls the same recipe from
 * a generated component (`fuse.json`). It runs during a component's init: `Kernel.element`, the
 * context read and `$effect` need an owner.
 */
import { untrack } from 'svelte';
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { PresetModuleName } from '$ixirjs/ui/preset';
import {
	LIST_ITEM_AS,
	LIST_ITEM_CLASS,
	declaresMotion
} from '$ixirjs/ui/components/list/item-class';
import { selectItem } from '$ixirjs/ui/components/overlay/popup/item';
import { ComboboxContext } from './bond.svelte';

type Props = () => Record<string, unknown>;

/** The item's own props, each read live through a thunk. Defaults are applied here. */
export type ComboboxItemInput<T> = {
	readonly id: () => string | null | undefined;
	readonly value: () => string | null | undefined;
	readonly data: () => T | undefined;
	readonly as: () => string | undefined;
};

/**
 * One option: builds and registers its atom by value (document order), then its element. Renders
 * its own element rather than mounting `Select.Item` and spreading into it (one component boundary
 * and a `spread_props` proxy per item). `ID` is the item's `$props.id()`. Returns
 * `{ bond, el, leaf, args }` — the shape fusion expects of a dispatching root.
 */
export function comboboxItem<T>(ID: string, input: ComboboxItemInput<T>, rest: Props) {
	const bond = ComboboxContext.getOrThrow('ComboboxItem must be used within a Combobox');
	// A prop default applies to `undefined` only, as Svelte's does.
	const value = () => {
		const own = input.value();
		return (own === undefined ? '' : own) as string;
	};

	// Live getters, not a `$derived` snapshot: the option is constructed once and read through.
	const item = selectItem<T>(
		{
			get id() {
				return input.id() ?? ID;
			},
			get value() {
				return value();
			},
			get data() {
				return input.data();
			}
		},
		bond
	);

	const withMotion = untrack(() => declaresMotion(rest()));

	// Registered by VALUE, at init, so membership follows document order.
	const release = bond.registerItem(untrack(value), item);
	$effect(() => release);

	// Composed by the seam after a consumer's own `onclick`, and skipped when they prevented the
	// default. Toggle (so multi-select can deselect; single-select replaces), then close only in
	// single-select. Updates `props.values`, which drives `allSelections` → chips.
	function onclick(event: MouseEvent) {
		event.preventDefault();
		if (item.isSelected) bond.unselect([value()]);
		else bond.select([value()]);
		if (!bond.props.multiple) bond.close();
	}

	const isSelected = $derived(item.isSelected);
	const isHighlighted = $derived(item.isHighlighted);
	const el = Kernel.element(rest, {
		preset: 'combobox.item' as PresetModuleName,
		class: LIST_ITEM_CLASS,
		state: bond,
		as: () => input.as() ?? LIST_ITEM_AS,
		layer: () => bond.props.presets?.item,
		...(withMotion ? { motion: () => rest().motion as never } : {}),
		attrs: () => {
			return {
				class: [
					'cursor-pointer',
					isHighlighted && 'bg-foreground/5',
					isSelected && 'bg-primary/5 hover:bg-primary/10 active:bg-primary/15',
					'border-border'
				]
					.filter(Boolean)
					.join(' '),
				id: item.domId,
				role: 'option',
				'data-highlighted': isHighlighted,
				'aria-selected': isSelected,
				'data-selected': isSelected ? '' : undefined,
				onclick
			};
		}
	});
	// Bound once: an identifier callee in `{@render}` compiles to a direct call — no snippet block,
	// no hydration anchor.
	return { bond, el, leaf: Kernel.render(el), args: { combobox: bond } };
}
