/**
 * DropdownMenu's parts as plain functions — the ONE definition of what each part does at init.
 * Each part calls its recipe and renders the result; the `ixir()` Vite plugin's fusion calls the same
 * recipes from a generated component (`fuse.json`). Every recipe runs during a component's init:
 * `Kernel.element`, the context read and `$effect` need an owner.
 */
import { untrack } from 'svelte';
import { createAttachmentKey } from 'svelte/attachments';
import { BROWSER } from 'esm-env';
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { PresetModuleName } from '$ixirjs/ui/preset';
import {
	LIST_ITEM_AS,
	LIST_ITEM_CLASS,
	declaresMotion
} from '$ixirjs/ui/components/list/item-class';
import { menuItem } from '$ixirjs/ui/components/overlay/popup/item';
import { PopupBond } from '$ixirjs/ui/components/overlay/popup/bond.svelte';
import { clickTrigger, triggerAttrs } from '$ixirjs/ui/components/overlay/behavior.svelte';
import {
	defaultPlacements,
	fallback,
	writable,
	type PopoverRootInput
} from '$ixirjs/ui/components/popover/recipes.svelte';
import {
	DropdownMenuContext,
	committedId,
	menuKeydown,
	useMenuRoot,
	type DropdownMenuBondBase,
	type DropdownMenuBondProps
} from './bond.svelte';
import { stageLanding } from './landing';
import { hasQuery } from './query.svelte';
import type { DropdownMenuRootProps } from './types';

type Props = () => Record<string, unknown>;
type Placements = NonNullable<DropdownMenuRootProps['placements']>;

/** The root's own props, each read live through a thunk. Defaults are applied here. */
export type DropdownMenuRootInput = Omit<
	PopoverRootInput,
	'reference' | 'presets' | 'onopenchange'
> & {
	readonly presets: () => DropdownMenuRootProps['presets'];
	readonly onopenchange: () => DropdownMenuRootProps['onopenchange'];
};

/**
 * Mounts the Bond and the menu root behaviour (contexts, positioning, outside press), and wires the
 * controlled `open`. `ID` is the root's `$props.id()`. The root renders no element: it returns
 * `{ bond }`, and its children render in place.
 */
export function dropdownMenuRoot(ID: string, input: DropdownMenuRootInput, _rest?: Props) {
	const open = writable(() => fallback(input.open(), false), input.setOpen);
	let placements: Placements | undefined;

	// Live props: read through getters wherever the Bond needs them.
	const bondProps: DropdownMenuBondProps = {
		get id() {
			return ID;
		},
		get open() {
			return open.get();
		},
		get disabled() {
			return fallback(input.disabled(), false);
		},
		get placement() {
			return fallback(input.placement(), 'bottom' as const);
		},
		get offset() {
			return fallback(input.offset(), 2);
		},
		get position() {
			return fallback(input.position(), 'absolute' as const);
		},
		get placements() {
			return fallback(input.placements(), (placements ??= defaultPlacements())) ?? [];
		},
		get portal() {
			return input.portal();
		},
		get presets() {
			return input.presets();
		}
	};
	const bond = PopupBond.mount('dropdown-menu', bondProps);
	useMenuRoot(bond);
	// Controlled state: the Bond decides, the root writes, the callback fires after the write with
	// the staged `event`/`reason` a dismissal handed it.
	bond.bindCommit((next, context) => {
		open.set(next);
		input.onopenchange()?.(next, context);
	});
	return { bond };
}

/**
 * The trigger: registers its part id, then its element, dispatching (`as` is a consumer prop). The
 * shipped part destructures `as`; fused, it is read from `rest`. Returns `{ el, leaf, args }`. The
 * third argument is fusion's bindings slot, unused here.
 */
export function dropdownMenuTrigger(
	rest: Props,
	bond: DropdownMenuBondBase = DropdownMenuContext.getOrThrow(
		'<DropdownMenu.Trigger /> must be used within a <DropdownMenu.Root />'
	),
	_bindings?: undefined,
	ownAs: () => string | undefined = () => rest().as as string | undefined
) {
	const as = () => fallback(ownAs(), 'button');
	const id = Kernel.id(bond.id, `${bond.name}-trigger`);
	const release = bond.attachPart('trigger', id);
	$effect(() => release);

	// A real `<button>` carries `disabled` and no redundant role; anything else gets `role="button"`.
	// The server never renders the element, so it keeps the role either way, as Popover's does.
	const isButton = BROWSER && untrack(as) === 'button';
	// APG select-only combobox: a Select keeps focus here while its listbox is open, so this is the
	// combobox and it names the highlighted option. (A Combobox's input control carries those
	// instead; its trigger stays a plain button.)
	const selectOnly = bond.profile.selection && !bond.profile.customSelections;
	const click = clickTrigger(bond);
	const navigate = menuKeydown(bond);

	// A menu opened from its button lands on its first item (APG menu button). A selection listbox
	// keeps its own highlight: focus stays here and the option is named by `aria-activedescendant`.
	function highlightFirst() {
		if (bond.isOpen && !bond.profile.selection) bond.roving.first();
	}

	function onclick(event: MouseEvent) {
		click.onclick(event);
		highlightFirst();
	}

	function onkeydown(event: KeyboardEvent) {
		// An arrow on a closed button opens it; the navigation below then lands first/last.
		const arrow = event.key === 'ArrowDown' || event.key === 'ArrowUp';
		if (arrow && !bond.isOpen && bond.triggerToggles && !bond.isDisabled) {
			bond.stageOpenChange({ event, reason: 'trigger' });
			bond.open();
			// A listbox with a committed value opens on it (APG select-only combobox), not an edge.
			const committed = committedId(bond);
			if (bond.isOpen && committed !== undefined) {
				event.preventDefault();
				bond.roving.goto(committed);
				return;
			}
			// The items register only once the content mounts, so the edge is staged for it.
			if (bond.isOpen) stageLanding(bond, event.key === 'ArrowUp' ? 'last' : 'first');
		}
		// Arrow / Home / End navigation and printable-key typeahead — what `navigationCapability`
		// and `typeaheadCapability` projected onto the `trigger` role.
		navigate(event);
		if (bond.isDisabled) return;
		if (event.key === 'Enter' || event.key === ' ') {
			// Open menu with a highlighted item: activate it. Otherwise the trigger's own gesture.
			const active = bond.isOpen ? bond.roving.activeItem : null;
			if (active) {
				event.preventDefault();
				active.element?.click();
			} else if (bond.triggerToggles) {
				click.onkeydown(event);
				highlightFirst();
			}
			return;
		}
		// Tab leaves: close, and let the browser move focus on as usual.
		if (event.key === 'Tab') {
			if (bond.isOpen) bond.close();
			return;
		}
		if (event.key === 'Escape') bond.close();
	}

	function activeDescendant() {
		const active = bond.roving.activeId;
		return active === null ? undefined : bond.itemDomId(active);
	}

	// Hover-opened menus start tracking the position before they open.
	function onpointerenter() {
		bond.tracking = true;
	}

	// A text control inside (`Combobox.Control`, `Select.Query`) is the combobox and owns its ARIA
	// and the tab stop (APG editable combobox); the trigger around it is then only a clickable
	// wrapper — no role, no tab stop, no popup state, or the input nests inside a second control.
	// ponytail: read from the DOM once at mount; a control toggled in later is not seen. Move to a
	// part id the control registers on the Bond if that ever matters.
	let wrapsInput = $state(false);
	const inputKey = createAttachmentKey();
	const detectInput = (node: HTMLElement) => {
		wrapsInput = node.querySelector('[role="combobox"]') !== null;
	};

	const el = Kernel.element(rest, {
		preset: `${bond.name}.trigger` as PresetModuleName,
		class: 'flex w-fit cursor-pointer rounded-md p-2',
		state: bond,
		as,
		layer: () => bond.props.presets?.trigger,
		attrs: () => {
			const handlers = {
				onclick: bond.triggerToggles ? onclick : undefined,
				onkeydown,
				onpointerenter,
				[inputKey]: detectInput
			};
			const type = as() === 'button' ? 'button' : undefined;
			if (wrapsInput) return { type, id, ...handlers };
			// A query input elsewhere (in the content) is the combobox; this stays the button opening it.
			const combobox = selectOnly && !hasQuery(bond);
			return {
				type,
				id,
				role: combobox ? 'combobox' : isButton ? '' : 'button',
				...triggerAttrs(bond, bond.ariaHasPopup),
				...(combobox ? { 'aria-activedescendant': activeDescendant() } : {}),
				disabled: isButton ? bond.isDisabled : undefined,
				...handlers
			};
		}
	});
	// Bound once: an identifier callee in `{@render}` compiles to a direct call — no snippet block,
	// no hydration anchor.
	return { el, leaf: Kernel.render(el), args: { popover: bond } };
}

/** The item's own props, each read live through a thunk. Defaults are applied here. */
export type DropdownMenuItemInput = {
	readonly id: () => string | undefined;
	readonly disabled: () => boolean | undefined;
	readonly as: () => string | undefined;
};

/**
 * One menu item: builds and registers its atom (document order), then its element. `ID` is the
 * item's `$props.id()`, the identity when no `id` is passed. Returns `{ bond, el, leaf, args }` — the
 * shape fusion expects of a dispatching root; `args.menuItem` is the item's controller.
 */
export function dropdownMenuItem(ID: string, input: DropdownMenuItemInput, rest: Props) {
	const menu = DropdownMenuContext.getOrThrow(
		'<DropdownMenuItem> must be used within a <DropdownMenu>.'
	);
	// A prop default applies to `undefined` only, as Svelte's does.
	const id = () => {
		const own = input.id();
		return own === undefined ? ID : own;
	};

	// Live getters, not a `$derived` snapshot: typeahead reads `props.disabled` through this object.
	const item = menuItem(
		{
			get id() {
				return id();
			},
			get disabled() {
				return input.disabled();
			}
		},
		menu
	);

	// Asked once, at init: only an item that declares motion pays for the motion leaf.
	const withMotion = untrack(() => declaresMotion(rest()));

	// Registered at init so membership follows document order; released on teardown. The key is the
	// identity the item was mounted with, read once — re-keying an item is not a supported change.
	const release = menu.registerItem(untrack(id), item);
	$effect(() => release);

	// Composed by the seam ahead of a consumer's own `onclick`: theirs runs first and this is
	// skipped when they prevented the default, which is what keeps the menu open on demand.
	function onclick(event: MouseEvent) {
		event.preventDefault();
		item.close(event);
	}

	// Enter/Space activate: a real click, so the consumer's `onclick` runs before the menu closes.
	function onkeydown(event: KeyboardEvent) {
		if (event.defaultPrevented || input.disabled()) return;
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		(event.currentTarget as HTMLElement).click();
	}

	const ITEM_CLASS =
		'border-border last:border-b-0 hover:bg-foreground/5 active:bg-foreground/10 outline-primary cursor-pointer border-b';
	const isHighlighted = $derived(item.isHighlighted);
	const el = Kernel.element(rest, {
		preset: `${menu.name}.item` as PresetModuleName,
		class: LIST_ITEM_CLASS,
		state: menu,
		as: () => input.as() ?? LIST_ITEM_AS,
		layer: () => menu.props.presets?.item,
		...(withMotion ? { motion: () => rest().motion as never } : {}),
		attrs: () => {
			return {
				// The highlight class only on the highlighted item, as `Select.Item` does: no bytes on
				// the rest.
				class: isHighlighted ? `${ITEM_CLASS} bg-foreground/5` : ITEM_CLASS,
				id: item.domId,
				role: 'menuitem',
				'aria-disabled': input.disabled() ? true : undefined,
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
	return { bond: menu, el, leaf: Kernel.render(el), args: { menuItem: item } };
}
