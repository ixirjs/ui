/**
 * Toast's parts as plain functions — the ONE definition of what each part does at init. Each
 * `toast-*.svelte` calls its recipe and renders the result; the `ixir()` Vite plugin's fusion calls
 * the same recipes from one generated component per static `<Toast.Root>` subtree (`fuse.json`).
 * Every recipe runs during a component's init: `Kernel.element`, context and `$effect` need an owner.
 *
 * Every part dispatches, so each returns `{ el, leaf, args }` — the element, its render leaf (bound
 * once here, so `{@render leaf(…)}` stays a direct call) and the snippet argument.
 *
 * `Toast.Close` calls its consumer's `onclick`/`onkeydown` itself. The shipped part passes them (and
 * `as`/`base`) as `own`; a fused call site has every attribute in `rest`, so the recipe reads them
 * there and keeps them out of what the Kernel merges.
 */
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import { isDisabled, pressKeydown, shouldSkipPolicy } from '$ixirjs/ui/capability';
import { label } from './labels';
import type { Base } from '$ixirjs/ui/authoring';
import type { StateChangeCallback } from '$ixirjs/ui/types';
import { ToastBond, ToastContext, type ToastBondProps } from './bond.svelte';
import type { ToastLabels, ToastPoliteness, ToastPresets } from './types';

type Props = () => Record<string, unknown>;

/** The toast a part belongs to — the Root's shared Bond, or a thrown usage error. */
const toastBond = (part: string) =>
	ToastContext.getOrThrow(`<Toast.${part} /> must be used within a <Toast.Root />`);

/** The root's own props, each read live through a thunk (an accessor literal is V8's slow path). */
export type ToastRootInput = {
	readonly open: () => boolean | undefined;
	readonly as: () => string | undefined;
	readonly base: () => Base | undefined;
	readonly disabled: () => boolean | undefined;
	readonly duration: () => number | undefined;
	readonly dismissible: () => boolean | undefined;
	readonly politeness: () => ToastPoliteness | undefined;
	readonly presets: () => ToastPresets | undefined;
	readonly labels: () => Partial<ToastLabels> | undefined;
	readonly onpausechange: () => ((paused: boolean) => void) | undefined;
	readonly onopenchange: () => StateChangeCallback<boolean, ToastBond> | undefined;
	/** Read once, at init, by design. */
	readonly factory?: ((props: ToastBondProps) => ToastBond) | undefined;
	/**
	 * The shipped root's `$bindable` write. A fused root has no binding to write (the plugin refuses
	 * `bind:open`), so without it the recipe keeps the override itself — what Svelte does for an
	 * unbound prop the component reassigns: local until the caller passes a new value.
	 */
	readonly write?: ((open: boolean) => void) | undefined;
};

// A standalone toast is its own polite status region; inside a region that is already live
// (see `Toaster`) the item passes `'off'` so regions do not nest. `role="alert"` already
// implies assertive + atomic.
const LIVE = {
	off: {},
	polite: { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' },
	assertive: { role: 'alert' }
} as const;

/** An unbound `open` the toast reassigns: reset whenever the caller's value changes. */
function ownOpen(open: () => boolean | undefined) {
	let value = $derived(open() ?? true);
	return { get: () => value, set: (next: boolean) => (value = next) };
}

/** Builds and shares the Bond, wires the controlled `open`, then the root element. */
export function toastRoot(id: string, input: ToastRootInput, rest: Props) {
	const own = input.write ? undefined : ownOpen(input.open);
	const read = own ? own.get : () => input.open() ?? true;
	const write = own ? own.set : input.write!;
	const bondProps = {
		get id() {
			return id;
		},
		get open() {
			return read();
		},
		set open(next: boolean) {
			write(next);
		},
		get disabled() {
			return input.disabled() ?? false;
		},
		get dismissible() {
			return input.dismissible() ?? true;
		},
		get duration() {
			return input.duration() ?? 0;
		},
		get presets() {
			return input.presets();
		},
		get labels() {
			return input.labels();
		}
	};
	const build = input.factory;
	const bond = ToastContext.share(build ? build(bondProps) : ToastBond.create(bondProps));
	// Controlled state: the Bond decides, the root writes, the callback fires after the write.
	bond.bindCommit((next, context) => {
		write(next);
		input.onopenchange()?.(next, context);
	});

	// Hover and focus hold the auto-dismiss timer (WCAG 2.2.1); the Bond keeps the time left.
	function hold(source: 'pointer' | 'focus', held: boolean) {
		const was = bond.isPaused;
		bond.hold(source, held);
		if (bond.isPaused !== was) input.onpausechange()?.(bond.isPaused);
	}
	const onpointerenter = () => hold('pointer', true);
	const onpointerleave = () => hold('pointer', false);
	const onfocusin = () => hold('focus', true);
	function onfocusout(event: FocusEvent) {
		// Focus moving between the toast's own controls is not leaving it.
		const next = event.relatedTarget as Node | null;
		if (next && (event.currentTarget as HTMLElement).contains(next)) return;
		hold('focus', false);
	}

	const el = Kernel.element(rest, {
		preset: 'toast',
		// No base classes of its own — the preset owns this element's appearance entirely.
		class: '',
		state: bond,
		layer: () => input.presets()?.root,
		as: input.as,
		base: input.base,
		attrs: () => {
			const politeness = input.politeness() ?? 'polite';
			const isOpen = bond.props.open ?? false;
			const attrs: Record<string, unknown> = {
				id: bond.rootId,
				'aria-disabled': bond.props.disabled ? 'true' : 'false',
				'data-open': isOpen,
				'data-state': isOpen ? 'open' : 'closed',
				...LIVE[politeness],
				onpointerenter,
				onpointerleave,
				onfocusin,
				onfocusout
			};
			// Naming is prohibited on a role-less element, so labelling follows the live role.
			if (politeness !== 'off') {
				if (bond.titleId) attrs['aria-labelledby'] = bond.titleId;
				if (bond.descriptionId) attrs['aria-describedby'] = bond.descriptionId;
			}
			return attrs;
		}
	});
	return { bond, el, leaf: Kernel.render(el), args: { toast: bond } };
}

// Title and Description each hand the root their id at init — the live region's labelling without
// a registry. Written out twice so each part's preset key stays a literal.
export function toastTitle(rest: Props, bond = toastBond('Title')) {
	const id = Kernel.id(bond.id, 'toast-title');
	bond.titleId = id;

	const el = Kernel.element(rest, {
		preset: 'toast.title',
		class: 'border-border',
		state: bond,
		layer: () => bond.props.presets?.title,
		as: () => (rest().as as string | undefined) ?? 'p',
		base: () => rest().base as Base | undefined,
		attrs: () => ({ id })
	});
	return { el, leaf: Kernel.render(el), args: { toast: bond } };
}

export function toastDescription(rest: Props, bond = toastBond('Description')) {
	const id = Kernel.id(bond.id, 'toast-description');
	bond.descriptionId = id;

	const el = Kernel.element(rest, {
		preset: 'toast.description',
		class: 'border-border',
		state: bond,
		layer: () => bond.props.presets?.description,
		as: () => (rest().as as string | undefined) ?? 'p',
		base: () => rest().base as Base | undefined,
		attrs: () => ({ id })
	});
	return { el, leaf: Kernel.render(el), args: { toast: bond } };
}

/** The close button's own props: the shipped part destructures them; fused, they arrive in `rest`. */
export type ToastCloseOwn = {
	as?: string | undefined;
	base?: Base | undefined;
	onclick?: ((event: MouseEvent) => void) | undefined;
	onkeydown?: ((event: KeyboardEvent) => void) | undefined;
};
const CLOSE_OWN = new Set(['as', 'base', 'onclick', 'onkeydown']);

export function toastClose(rest: Props, bond = toastBond('Close'), own?: () => ToastCloseOwn) {
	const props: () => ToastCloseOwn = own ?? (rest as () => ToastCloseOwn);
	// Fused only: the shipped part already destructured its own props out of `rest`.
	const others: Props = own
		? rest
		: () => {
				const all = rest();
				const out: Record<string, unknown> = {};
				for (const key in all) if (!CLOSE_OWN.has(key)) out[key] = all[key];
				return out;
			};
	const as = () => props().as ?? 'button';

	// The close policy: a consumer handler runs first and cancels by preventing default; the part
	// then skips secondary buttons, repeats and a non-dismissible toast, stages the reason, stops
	// propagation and closes.
	const undismissible = () => bond.props.dismissible === false;
	function dismiss(event: Event) {
		bond.stageOpenChange({ event, reason: 'close-button' });
		event.stopPropagation();
		bond.close();
	}
	function onclick(event: MouseEvent) {
		props().onclick?.(event);
		if (!shouldSkipPolicy(undismissible, bond as never, event)) dismiss(event);
	}
	const press = pressKeydown((event) => {
		if (!isDisabled(undismissible, bond as never, event)) dismiss(event);
	});
	function onkeydown(event: KeyboardEvent) {
		props().onkeydown?.(event);
		press(event);
	}

	const el = Kernel.element(others, {
		preset: 'toast.close',
		class: 'cursor-pointer text-current h-6',
		state: bond,
		layer: () => bond.props.presets?.close,
		as,
		base: () => props().base,
		attrs: () => {
			const button = as() === 'button';
			const attrs: Record<string, unknown> = {
				type: button ? 'button' : undefined,
				role: button ? undefined : 'button',
				tabindex: button ? undefined : 0,
				id: bond.closeId,
				'aria-label': label(bond.props.labels, 'close'),
				onclick,
				onkeydown
			};
			if (undismissible()) {
				attrs.disabled = true;
				attrs['aria-disabled'] = 'true';
				attrs.tabindex = -1;
			}
			return attrs;
		}
	});
	return { el, leaf: Kernel.render(el), args: { toast: bond } };
}
