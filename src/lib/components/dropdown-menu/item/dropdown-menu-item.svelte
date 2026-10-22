<script lang="ts">
	import { untrack } from 'svelte';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { PresetModuleName } from '$ixirjs/ui/preset';
	import {
		LIST_ITEM_AS,
		LIST_ITEM_CLASS,
		declaresMotion
	} from '$ixirjs/ui/components/list/item-class';
	import { DropdownMenuContext } from '$ixirjs/ui/components/dropdown-menu/bond.svelte';
	import { menuItem } from '$ixirjs/ui/components/overlay/popup/item';
	import type { DropdownMenuItemProps } from './types';

	const menu = DropdownMenuContext.getOrThrow(
		'<DropdownMenuItem> must be used within a <DropdownMenu>.'
	);

	const ID = $props.id();
	// `class` and `preset` deliberately stay in restProps: the seam reads the consumer's class from
	// there (pulling it out would drop it from the composed array) and falls back to `spec.preset`.
	let {
		id = ID,
		disabled = undefined,
		as = LIST_ITEM_AS,
		children = undefined,
		...restProps
	}: DropdownMenuItemProps = $props();

	// Live getters, not a `$derived` snapshot: typeahead reads `props.disabled` through this object.
	const item = menuItem(
		{
			get id() {
				return id;
			},
			get disabled() {
				return disabled;
			}
		},
		menu
	);

	// Asked once, at init: only an item that declares motion pays for the motion leaf.
	const withMotion = untrack(() => declaresMotion(restProps));

	// Registered at init so membership follows document order; released on teardown. The key is the
	// identity the item was mounted with, read once — re-keying an item is not a supported change.
	const release = menu.registerItem(
		untrack(() => id),
		item
	);
	$effect(() => release);

	// Composed by the seam ahead of a consumer's own `onclick`: theirs runs first and this is
	// skipped when they prevented the default, which is what keeps the menu open on demand.
	function onclick(event: MouseEvent) {
		event.preventDefault();
		item.close(event);
	}

	// Enter/Space activate: a real click, so the consumer's `onclick` runs before the menu closes.
	function onkeydown(event: KeyboardEvent) {
		if (event.defaultPrevented || disabled) return;
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		(event.currentTarget as HTMLElement).click();
	}

	export function getController() {
		return item;
	}

	const ITEM_CLASS =
		'border-border last:border-b-0 hover:bg-foreground/5 active:bg-foreground/10 outline-primary cursor-pointer border-b';
	const isHighlighted = $derived(item.isHighlighted);
	const el = Kernel.element(() => restProps, {
		preset: `${menu.name}.item` as PresetModuleName,
		class: LIST_ITEM_CLASS,
		state: menu,
		as: () => as,
		layer: () => menu.props.presets?.item,
		...(withMotion ? { motion: () => restProps.motion as never } : {}),
		attrs: () => {
			return {
				// The highlight class only on the highlighted item, as `Select.Item` does: no bytes on
				// the rest.
				class: isHighlighted ? `${ITEM_CLASS} bg-foreground/5` : ITEM_CLASS,
				id: item.domId,
				role: 'menuitem',
				'aria-disabled': disabled ? true : undefined,
				// Roving tabindex: only the highlighted item is a tab stop, and focus follows the
				// highlight (`menuKeydown`), so Tab leaves the menu instead of walking every item.
				tabIndex: isHighlighted ? 0 : -1,
				'data-highlighted': isHighlighted,
				onclick,
				onkeydown
			};
		}
	});
	// Bound once: an identifier callee in `{@render}` compiles to a direct call — no snippet block,
	// no hydration anchor.
	const leaf = Kernel.render(el);
</script>

{@render leaf(el, children, { menuItem: item })}
