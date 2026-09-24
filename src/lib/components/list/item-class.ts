/**
 * What a `List.Item` renders as, in one place.
 *
 * An authoring internal, deliberately NOT exported from `./index.ts`: it exists so a component that
 * used to *mount* `<List.Item>` can render the same element itself without the boundary, and a
 * consumer has no use for it. Keeping it off the barrel also keeps `select-item`/`dropdown-menu-item`
 * from importing the `List` atom namespace at all.
 */
export const LIST_ITEM_AS = 'li';

/**
 * The shared base class. `List.Item`, `Select.Item`, `DropdownMenu.Item` and `Combobox.Item` each pass
 * it as their part's `class`; the seam then places the preset after it and the consumer's last.
 */
export const LIST_ITEM_CLASS = 'flex w-full gap-2 px-4 py-1';

/**
 * Whether an item's props ask for the Kernel-owned motion path (`onmount`/`ondestroy` or a motion
 * prop). Declaring motion unconditionally would put EVERY item on the motion leaf, so an item asks
 * once, at init (`untrack(() => declaresMotion(restProps))`), and only one that declares it pays.
 */
export function declaresMotion(props: Record<string, unknown>): boolean {
	return Boolean(
		props.onmount ??
		props.ondestroy ??
		props.animate ??
		props.enter ??
		props.exit ??
		props.initial ??
		props.motion
	);
}
