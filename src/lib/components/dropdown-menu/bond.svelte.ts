import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import {
	PopoverContext,
	type PopoverBondProps,
	type PopoverBondBase
} from '$ixirjs/ui/components/popover/bond.svelte';
import { OverlayContext } from '$ixirjs/ui/components/overlay/model.svelte';
import { useOutsidePress, usePositioned } from '$ixirjs/ui/components/overlay/behavior.svelte';
import type { TypeaheadSource } from '$ixirjs/ui/capability';
import type { DropdownMenuPresets } from './types';
import type { DropdownMenuBond } from '$ixirjs/ui/components/overlay/popup/types';
export type { DropdownMenuBond } from '$ixirjs/ui/components/overlay/popup/types';
export type DropdownMenuBondBase<Props extends DropdownMenuBondProps = DropdownMenuBondProps> =
	Omit<DropdownMenuBond, 'props'> & { readonly props: Props };

export type DropdownMenuBondProps = PopoverBondProps & {
	presets?: DropdownMenuPresets | undefined;
};

/**
 * What the menu holds per registered item. The rendered item classes (`DropdownMenuItemAtom`,
 * `SelectItemAtom`) satisfy it; `element` resolves by rendered id, so no capture attachment is
 * minted per item.
 */
export interface DropdownMenuItem {
	readonly id: string;
	readonly element: HTMLElement | null;
	readonly props: { readonly disabled?: boolean | undefined; readonly label?: string | undefined };
}

/** Ordered item ids plus the searchable entries behind them. The registration `Map` is the default. */
export interface MenuItemSource<T = DropdownMenuItem | undefined> extends TypeaheadSource<T> {
	readonly keys: readonly string[];
}

/**
 * Outside the class because `keys`/`entries` must stay getters — typeahead and the roving backing
 * hold this object and read through it — and inside an object literal `this` is the literal.
 */
export function menuSource(
	keys: () => readonly string[],
	entries: () => readonly (readonly [string, DropdownMenuItem | undefined])[],
	indexOf: (id: string) => number
): MenuItemSource {
	return {
		get keys() {
			return keys();
		},
		get entries() {
			return entries();
		},
		indexOf
	};
}

export const DropdownMenuContext = Kernel.context<DropdownMenuBondBase>('bond/dropdown-menu');

// ─── Behaviour written into the parts ───────────────────────────────────────────────────────────

const MOVES = { ArrowDown: 'next', ArrowUp: 'previous', Home: 'first', End: 'last' } as const;

/**
 * Arrow / Home / End navigation plus printable-key typeahead — what `navigationCapability` and
 * `typeaheadCapability` projected onto the `container` and `trigger` roles.
 */
export function menuKeydown(bond: DropdownMenuBondBase) {
	return (event: KeyboardEvent): void => {
		const before = bond.roving.activeId;
		const move = MOVES[event.key as keyof typeof MOVES];
		// Only an open menu owns them: a closed context-menu target wraps a whole region (a grid
		// row), whose own arrows must reach it. A closed button opens first, so it is open here.
		if (move && bond.isOpen && !event.defaultPrevented) {
			bond.roving[move]();
			// Navigation keys never scroll the page or move a text caret.
			event.preventDefault();
		}
		bond.typeahead.handleKeydown(event);
		followHighlight(bond, before);
	};
}

/**
 * A menu moves real focus with the highlight (roving tabindex: the highlighted item is the one tab
 * stop). A selection listbox keeps focus on its combobox and names the option through
 * `aria-activedescendant` instead, so the option is only scrolled into view — focus never follows.
 */
/** A selection listbox's committed option id, if any — items register by value, so it IS the id. */
export function committedId(bond: DropdownMenuBondBase): string | undefined {
	return bond.profile.selection ? (bond.props as { values?: string[] }).values?.[0] : undefined;
}

function followHighlight(bond: DropdownMenuBondBase, before: string | null): void {
	if (!bond.isOpen || bond.roving.activeId === before) return;
	const element = bond.roving.activeItem?.element;
	if (bond.profile.selection) element?.scrollIntoView({ block: 'nearest' });
	else element?.focus();
}

/**
 * Everything every menu root does besides its own props: publish the Bond under the popover,
 * overlay-host and menu context keys, and wire the positioned-overlay behaviour. Init-time.
 */
export function useMenuRoot(bond: DropdownMenuBondBase): void {
	PopoverContext.share(bond);
	OverlayContext.share(bond);
	DropdownMenuContext.share(bond);
	// A trigger wrapping a text control (`Combobox.Control`, `Select.Query`) is only a presentational
	// wrapper; the control inside is the combobox and the tab stop, so focus goes back there.
	usePositioned(bond, {
		restoreFocus: () => {
			const trigger = bond.element('trigger');
			return trigger?.querySelector<HTMLElement>('[role="combobox"]') ?? trigger;
		}
	});
	useOutsidePress(bond, {
		event: 'click',
		onDismiss: (event, o) => (o as PopoverBondBase).onclickoutside?.(event, o as PopoverBondBase)
	});
}
