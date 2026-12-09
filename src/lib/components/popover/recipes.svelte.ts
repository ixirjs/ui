/**
 * Popover's Root and Trigger as plain functions — the ONE definition of what each does at init. The
 * shipped parts call them; the `ixir()` Vite plugin's fusion calls the same recipes from one
 * generated component per static `<Popover.Root>` (`fuse.json`). Every recipe runs during a
 * component's init: the Bond's mount, context, `Kernel.element` and `$effect` need an owner.
 */
import { untrack } from 'svelte';
import { BROWSER } from 'esm-env';
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { PresetModuleName } from '$ixirjs/ui/preset';
import { PopupBond } from '$ixirjs/ui/components/overlay/popup/bond.svelte';
import { OverlayContext } from '$ixirjs/ui/components/overlay/model.svelte';
import {
	clickTrigger,
	triggerAttrs,
	useOutsidePress,
	usePositioned
} from '$ixirjs/ui/components/overlay/behavior.svelte';
import { PopoverContext, type PopoverBondBase } from './bond.svelte';
import type { PopoverRootProps } from './types';

type Props = () => Record<string, unknown>;
type Placements = NonNullable<PopoverRootProps['placements']>;

/** A prop default: applied to `undefined` only, as Svelte's is. */
export const fallback = <T, D>(value: T, otherwise: D) =>
	(value === undefined ? otherwise : value) as Exclude<T, undefined> | D;

/** The default `placements`, fresh per root as a prop default is. */
export const defaultPlacements = (): Placements => [
	'bottom-start',
	'bottom-end',
	'top-start',
	'top-end',
	'bottom',
	'top'
];

/**
 * A root prop the Bond writes back. The shipped root passes its `$bindable`'s own setter, so it
 * pays nothing here. A fused root has no binding (`bind:open` is refused) and keeps a writable
 * derived instead: it follows the caller until written, as an unbound prop does.
 */
export function writable<T>(get: () => T, set: ((next: T) => void) | undefined) {
	if (set) return { get, set };
	let local = $derived(get());
	return {
		get: () => local,
		set: (next: T) => {
			local = next;
		}
	};
}

/** The root's own props, each read live through a thunk. Defaults are applied here. */
export type PopoverRootInput = {
	readonly open: () => boolean | undefined;
	readonly disabled: () => boolean | undefined;
	readonly placements: () => PopoverRootProps['placements'];
	readonly placement: () => PopoverRootProps['placement'];
	readonly offset: () => PopoverRootProps['offset'];
	readonly position: () => PopoverRootProps['position'];
	readonly portal: () => PopoverRootProps['portal'];
	readonly presets: () => PopoverRootProps['presets'];
	readonly reference: () => PopoverRootProps['reference'];
	readonly onopenchange: () => PopoverRootProps['onopenchange'];
	/** The shipped root's `$bindable` write-back. */
	readonly setOpen?: (next: boolean) => void;
};

/**
 * Mounts and shares the Bond, wires the controlled `open`, positioning and outside press. `ID` is
 * the root's `$props.id()`. The root renders no element: it returns `{ bond }`, and its children
 * render in place.
 */
export function popoverRoot(ID: string, input: PopoverRootInput, _rest?: Props) {
	// The nearest overlay host: an owning overlay gates this popover's open state.
	const owner = OverlayContext.get();
	const open = writable(() => fallback(input.open(), false), input.setOpen);
	let placements: Placements | undefined;

	// Live props: read through getters wherever the Bond needs them.
	const bondProps = {
		get id() {
			return ID;
		},
		get open() {
			return open.get() && (owner?.isOpen ?? true);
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
	const bond = PopoverContext.share(PopupBond.mount('popover', bondProps));
	OverlayContext.share(bond);
	// Controlled state: the Bond decides, the root writes, the callback fires after the write with
	// the staged `event`/`reason` a dismissal handed it.
	bond.bindCommit((next, context) => {
		open.set(next);
		input.onopenchange()?.(next, context);
	});
	// An explicit anchor replaces the trigger as the positioning reference, so content can follow a
	// caret, a text range or any other rect no element occupies. A bare function is read as
	// `getBoundingClientRect`; re-reading it here keeps a changing anchor live.
	$effect(() => {
		const reference = input.reference();
		bond.virtualElement =
			typeof reference === 'function'
				? { getBoundingClientRect: () => reference() }
				: (reference ?? undefined);
	});

	usePositioned(bond);
	useOutsidePress(bond, {
		event: 'click',
		onDismiss: (event, o) => (o as PopoverBondBase).onclickoutside?.(event, o as PopoverBondBase)
	});
	return { bond };
}

/** The trigger's `as`/`base`: the shipped part destructures them; fused, they are read from `rest`. */
export type PopoverTriggerOwn = {
	readonly as: () => string | undefined;
	readonly base: () => unknown;
};

/**
 * The trigger: registers its part id, then its element, dispatching (`as`/`base` are consumer
 * props). Returns `{ el, leaf, args }`. The third argument is fusion's bindings slot, unused here.
 */
export function popoverTrigger(
	rest: Props,
	bond: PopoverBondBase = PopoverContext.getOrThrow(
		'<PopoverTrigger /> must be used within a <Popover />'
	),
	_bindings?: undefined,
	own: PopoverTriggerOwn = {
		as: () => rest().as as string | undefined,
		base: () => rest().base
	}
) {
	const as = () => fallback(own.as(), 'button');
	const id = Kernel.id(bond.id, `${bond.name}-trigger`);
	const release = bond.attachPart('trigger', id);
	$effect(() => release);

	// A real `<button>` carries `disabled` and no redundant role; anything else gets `role="button"`.
	// The server never renders the element, so it keeps the role either way — as it always did. The
	// tag is decided once at init (`Kernel.element`'s `as` thunk reads it then too).
	const isButton = BROWSER && untrack(as) === 'button';
	const click = clickTrigger(bond);
	// A hover-profile trigger (Tooltip) is described by its content, not a control for it: no
	// `aria-haspopup`/`aria-expanded`/`aria-controls`, no click or Enter/Space toggle, no Tab into it.
	const describes = bond.profile.trigger === 'hover';

	// Enter/Space toggle (from the core), then the popover's own routing: Tab moves into the content,
	// Escape closes from the trigger.
	function onkeydown(event: KeyboardEvent) {
		if (!describes) click.onkeydown(event);
		if (bond.isDisabled) return;
		if (event.key === 'Tab' && !describes) {
			bond.element('content')?.focus();
			return;
		}
		if (event.key === 'Escape') bond.close();
	}

	// Hover-opened popovers start tracking the position before they open.
	function onpointerenter() {
		bond.tracking = true;
	}

	const el = Kernel.element(rest, {
		preset: `${bond.name}.trigger` as PresetModuleName,
		class: 'flex w-fit cursor-pointer rounded-md p-2',
		state: bond,
		as,
		// Declared, not discovered: Kernel escalates to a renderer only for a `base` the part names,
		// and this one is a documented consumer prop (`<Popover.Trigger base={Button} />`).
		base: own.base as never,
		layer: () => bond.props.presets?.trigger,
		attrs: () => ({
			type: as() === 'button' ? 'button' : undefined,
			id,
			role: isButton ? '' : 'button',
			...(describes
				? {
						// A lazy surface (Tooltip) is absent while closed: name it only while it renders.
						'aria-describedby':
							bond.isSurfaceMounted !== false ? bond.partId('content') : undefined,
						tabindex: bond.isDisabled ? -1 : 0
					}
				: triggerAttrs(bond)),
			disabled: isButton ? bond.isDisabled : undefined,
			onclick: describes ? undefined : click.onclick,
			onkeydown,
			onpointerenter
		})
	});
	// Bound once: an identifier callee in `{@render}` compiles to a direct call — no snippet block, no
	// hydration anchor.
	return { el, leaf: Kernel.render(el), args: { popover: bond } };
}
