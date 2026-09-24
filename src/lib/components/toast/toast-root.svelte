<script lang="ts">
	import { untrack } from 'svelte';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { ToastBond, ToastContext } from './bond.svelte';
	import type { ToastRootProps } from './types';

	const ID = $props.id();

	let {
		open = $bindable(true),
		as = undefined,
		base = undefined,
		disabled = false,
		duration = 0,
		dismissible = true,
		politeness = 'polite',
		presets = undefined,
		labels = undefined,
		onpausechange = undefined,
		factory = undefined,
		children = undefined,
		onopenchange = undefined,
		...restProps
	}: ToastRootProps = $props();

	// Live props; the `open` setter is the commit: the callback fires after the write with the
	// staged reason, never for an equal value.
	const bondProps = {
		get id() {
			return ID;
		},
		get open() {
			return open;
		},
		set open(next: boolean) {
			const changed = next !== open;
			open = next;
			if (changed) onopenchange?.(next, { bond, ...bond.takeOpenChangeContext() });
		},
		get disabled() {
			return disabled;
		},
		get dismissible() {
			return dismissible;
		},
		get duration() {
			return duration;
		},
		get presets() {
			return presets;
		},
		get labels() {
			return labels;
		}
	};
	// `factory` is read once, at init, by design.
	const build = untrack(() => factory);
	const bond = ToastContext.share(build ? build(bondProps) : ToastBond.create(bondProps));
	export const getBond = () => bond;

	// Hover and focus hold the auto-dismiss timer (WCAG 2.2.1); the Bond keeps the time left.
	function hold(source: 'pointer' | 'focus', held: boolean) {
		const was = bond.isPaused;
		bond.hold(source, held);
		if (bond.isPaused !== was) onpausechange?.(bond.isPaused);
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

	// A standalone toast is its own polite status region; inside a region that is already live
	// (see `Toaster`) the item passes `'off'` so regions do not nest. `role="alert"` already
	// implies assertive + atomic.
	const LIVE = {
		off: {},
		polite: { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' },
		assertive: { role: 'alert' }
	} as const;

	const el = Kernel.element(() => restProps, {
		preset: 'toast',
		// No base classes of its own — the preset owns this element's appearance entirely.
		class: '',
		state: bond,
		layer: () => presets?.root,
		as: () => as,
		base: () => base,
		attrs: () => {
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
	// Bound once: an identifier callee compiles to a direct call — no snippet block, no anchor.
	const leaf = Kernel.render(el);
</script>

{@render leaf(el, children, { toast: bond })}
