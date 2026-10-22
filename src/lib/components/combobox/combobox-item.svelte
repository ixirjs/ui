<script
	lang="ts"
	generics="T = unknown, E extends HtmlElementTagName = 'li', B extends Base = Base"
>
	import { untrack } from 'svelte';
	import type { Base, BasePropsOf, HtmlElementTagName } from '$ixirjs/ui/authoring';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { PresetModuleName } from '$ixirjs/ui/preset';
	import {
		LIST_ITEM_AS,
		LIST_ITEM_CLASS,
		declaresMotion
	} from '$ixirjs/ui/components/list/item-class';
	import { selectItem } from '$ixirjs/ui/components/overlay/popup/item';
	import { ComboboxContext } from './bond.svelte';
	import type { ComboboxItemProps } from './types';

	const bond = ComboboxContext.getOrThrow('ComboboxItem must be used within a Combobox');

	const ID = $props.id();
	// Renders its own element rather than mounting `Select.Item` and spreading into it (one component
	// boundary and a `spread_props` proxy per item). `class` and `preset` stay in restProps: the seam
	// reads the consumer's class from there and falls back to `spec.preset` — so the key is still
	// `preset ?? 'combobox.item'`.
	let {
		id = ID,
		value = '',
		data = undefined,
		as = LIST_ITEM_AS,
		children = undefined,
		...restProps
	}: ComboboxItemProps<T, E, B> & BasePropsOf<B> = $props();

	// Live getters, not a `$derived` snapshot: the option is constructed once and read through.
	const item = selectItem<T>(
		{
			get id() {
				return id ?? ID;
			},
			get value() {
				return value!;
			},
			get data() {
				return data;
			}
		},
		bond
	);

	const withMotion = untrack(() => declaresMotion(restProps));

	// Registered by VALUE, at init, so membership follows document order.
	const release = bond.registerItem(
		untrack(() => value),
		item
	);
	$effect(() => release);

	// Composed by the seam after a consumer's own `onclick`, and skipped when they prevented the
	// default. Toggle (so multi-select can deselect; single-select replaces), then close only in
	// single-select. Updates `props.values`, which drives `allSelections` → chips.
	function onclick(event: MouseEvent) {
		event.preventDefault();
		if (item.isSelected) bond.unselect([value]);
		else bond.select([value]);
		if (!bond.props.multiple) bond.close();
	}

	const isSelected = $derived(item.isSelected);
	const isHighlighted = $derived(item.isHighlighted);
	const el = Kernel.element(() => restProps, {
		preset: 'combobox.item' as PresetModuleName,
		class: LIST_ITEM_CLASS,
		state: bond,
		as: () => as,
		layer: () => bond.props.presets?.item,
		...(withMotion ? { motion: () => restProps.motion as never } : {}),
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
	const leaf = Kernel.render(el);
</script>

{@render leaf(el, children, { combobox: bond })}
