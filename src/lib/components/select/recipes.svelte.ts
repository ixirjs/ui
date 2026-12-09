/**
 * Select's item as a plain function — the ONE definition of what `Select.Item` does at init. The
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
import { selectItem as createSelectItem } from '$ixirjs/ui/components/overlay/popup/item';
import { SelectContext } from './bond.svelte';

type Props = () => Record<string, unknown>;

/** The item's own props, each read live through a thunk. Defaults are applied here. */
export type SelectItemInput<D> = {
	readonly id: () => string | undefined;
	readonly value: () => string | undefined;
	readonly data: () => D | undefined;
	readonly as: () => string | undefined;
};

/**
 * One option: builds and registers its atom by value (document order), then its element. `ID` is
 * the item's `$props.id()`, the identity when no `id` is passed. Returns `{ bond, el, leaf, args }` —
 * the shape fusion expects of a dispatching root.
 */
export function selectItem<D>(ID: string, input: SelectItemInput<D>, rest: Props) {
	const select = SelectContext.getOrThrow('<SelectItem> must be used within a <Select>.');

	// Live getters, not a `$derived` snapshot: the option is constructed once and read through.
	const item = createSelectItem<D>(
		{
			get id() {
				// A prop default applies to `undefined` only, as Svelte's does.
				const own = input.id();
				return own === undefined ? ID : own;
			},
			get value() {
				return input.value()!;
			},
			get data() {
				return input.data();
			}
		},
		select
	);

	// Asked once, at init: only an item that declares motion pays for the motion leaf.
	const withMotion = untrack(() => declaresMotion(rest()));

	// Registered by VALUE, at init, so membership follows document order.
	const key = untrack(input.value);
	const release = key == null ? undefined : select.registerItem(key, item);
	$effect(() => release);

	// Composed by the seam ahead of a consumer's own `onclick`: theirs runs first and this is
	// skipped when they prevented the default. `Combobox.Item` relies on exactly that.
	function onclick(event: MouseEvent) {
		event.preventDefault();
		item.select();
		select.close();
	}

	// Shared owner state changes for every option; only changed predicates rebuild presentation.
	const isSelected = $derived(item.isSelected);
	const isHighlighted = $derived(item.isHighlighted);
	const el = Kernel.element(rest, {
		preset: 'select.item' as PresetModuleName,
		class: LIST_ITEM_CLASS,
		state: select,
		as: () => input.as() ?? LIST_ITEM_AS,
		layer: () => select.props.presets?.item,
		...(withMotion ? { motion: () => rest().motion as never } : {}),
		attrs: () => {
			return {
				class: [
					'cursor-pointer',
					isHighlighted && 'bg-foreground/5',
					isSelected && 'bg-primary/5 hover:bg-primary/10 active:bg-primary/15'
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
	return { bond: select, el, leaf: Kernel.render(el), args: { selectItem: item } };
}
