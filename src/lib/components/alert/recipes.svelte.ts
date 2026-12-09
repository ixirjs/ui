/**
 * Alert's root as a plain function — the ONE definition of what it does at init. `alert-root.svelte`
 * calls it; the `ixir()` Vite plugin's fusion calls the same recipe from a generated component
 * (`fuse.json`). Only the root fuses: it renders nothing while closed, so every other part sits
 * inside a gate and stays a call-site component (unfused, a part inits only while open).
 */
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { Base } from '$ixirjs/ui/authoring';
import type { Factory, StateChangeCallback } from '$ixirjs/ui/types';
import { AlertBond, AlertContext } from './bond.svelte';
import type { AlertLabels, AlertPresets } from './types';

type Props = () => Record<string, unknown>;

/** The root's own props, each read live through a thunk (an accessor literal is V8's slow path). */
export type AlertRootInput = {
	readonly open: () => boolean | undefined;
	readonly disabled: () => boolean | undefined;
	readonly extend: () => Record<string, unknown> | undefined;
	readonly presets: () => AlertPresets | undefined;
	readonly labels: () => Partial<AlertLabels> | undefined;
	readonly onopenchange: () => StateChangeCallback<boolean, AlertBond> | undefined;
	readonly as: () => string | undefined;
	readonly base: () => Base | undefined;
	/** Read once, at init, by design. */
	readonly factory?: Factory<AlertBond> | undefined;
	/** The shipped root's `$bindable` write; a fused root has none (`bind:open` is not fused). */
	readonly setOpen?: ((next: boolean) => void) | undefined;
};

/**
 * Builds and shares the Bond, then the root element. Always shares: the root dispatches (a
 * consumer `base` may read the context) and every child is a call-site component. Returns
 * `{ bond, el, leaf, args, open }` — a dispatching root gated on `open()`.
 */
export function alertRoot(id: string, input: AlertRootInput, rest: Props) {
	// A prop the alert writes: a writable derived follows the caller's value until the alert writes
	// its own, and the caller's next change wins again — what an unbound prop does.
	let open = $derived(input.open() ?? true);
	const write = (next: boolean) => {
		open = next;
		input.setOpen?.(next);
	};
	const disabled = () => input.disabled() ?? false;
	const noExtend = {};
	// Live props: the Bond reads through these getters, so a prop change is seen where it is read.
	const bondProps = {
		get id() {
			return id;
		},
		get disabled() {
			return disabled();
		},
		get extend() {
			return input.extend() ?? noExtend;
		},
		get open() {
			return open;
		},
		set open(next: boolean | undefined) {
			write(next ?? true);
		},
		get presets() {
			return input.presets();
		},
		get labels() {
			return input.labels();
		}
	};
	const build = input.factory;
	const alert = AlertContext.share(build ? build(bondProps) : AlertBond.create(bondProps));
	// Controlled state: the Bond decides, the root writes, the callback fires after the write.
	alert.bindCommit((next, context) => {
		write(next);
		input.onopenchange()?.(next, context);
	});

	const el = Kernel.element(rest, {
		preset: 'alert',
		class:
			'alert border-border relative flex gap-1 rounded-md border p-4 transition-all duration-200',
		state: alert,
		// Dispatches: `as`/`base` and the lifecycle/transition props are part of this root's
		// contract (a live region a consumer may retag or animate), unlike `Card.Root`.
		as: input.as,
		base: input.base,
		layer: () => input.presets()?.root,
		variantProps: () => ({ disabled: disabled() }),
		// `role="alert"` already implies assertive + atomic, so no `aria-live`/`aria-atomic` beside it.
		// It stays the default for compatibility; a consumer `role` (`"status"` for a polite,
		// non-urgent message, `"none"` for static content) wins, as consumer props always do.
		attrs: () => ({
			class: ['bg-background text-foreground', disabled() && 'pointer-events-none opacity-50'],
			id: alert.rootId,
			'aria-disabled': disabled() ? 'true' : 'false',
			role: 'alert',
			'aria-labelledby': alert.hasTitle ? alert.titleId : undefined,
			'aria-describedby': alert.hasDescription ? alert.descriptionId : undefined
		})
	});
	// Bound once. The open gate costs one render block and anchor — the price of a closed alert
	// rendering nothing (`bind:open` brings it back).
	return { bond: alert, el, leaf: Kernel.render(el), args: { alert }, open: () => open };
}
