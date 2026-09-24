<script lang="ts">
	import { untrack } from 'svelte';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { AlertBond, AlertContext } from './bond.svelte';
	import type { AlertRootProps } from './types';
	import './alert.css';

	const ID = $props.id();

	let {
		as = undefined,
		base = undefined,
		disabled = false,
		extend = {},
		factory = undefined,
		open = $bindable(true),
		onopenchange = undefined,
		presets = undefined,
		labels = undefined,
		children = undefined,
		...restProps
	}: AlertRootProps = $props();

	// Live props: the Bond reads through these getters, so a prop change is seen where it is read.
	const bondProps = {
		get id() {
			return ID;
		},
		get disabled() {
			return disabled;
		},
		get extend() {
			return extend;
		},
		get open() {
			return open;
		},
		set open(next: boolean | undefined) {
			open = next ?? true;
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
	const alert = AlertContext.share(build ? build(bondProps) : AlertBond.create(bondProps));
	// Controlled state: the Bond decides, the root writes, the callback fires after the write.
	alert.bindCommit((next, context) => {
		open = next;
		onopenchange?.(next, context);
	});
	export const getBond = () => alert;

	const el = Kernel.element(() => restProps, {
		preset: 'alert',
		class:
			'alert border-border relative flex gap-1 rounded-md border p-4 transition-all duration-200',
		state: alert,
		// Dispatches: `as`/`base` and the lifecycle/transition props are part of this root's
		// contract (a live region a consumer may retag or animate), unlike `Card.Root`.
		as: () => as,
		base: () => base,
		layer: () => presets?.root,
		variantProps: () => ({ disabled }),
		// `role="alert"` already implies assertive + atomic, so no `aria-live`/`aria-atomic` beside it.
		// It stays the default for compatibility; a consumer `role` (`"status"` for a polite,
		// non-urgent message, `"none"` for static content) wins, as consumer props always do.
		attrs: () => ({
			class: ['bg-background text-foreground', disabled && 'pointer-events-none opacity-50'],
			id: alert.rootId,
			'aria-disabled': disabled ? 'true' : 'false',
			role: 'alert',
			'aria-labelledby': alert.hasTitle ? alert.titleId : undefined,
			'aria-describedby': alert.hasDescription ? alert.descriptionId : undefined
		})
	});
	// Bound once, in the script. The open gate below costs one render block and anchor — the price
	// of a closed alert rendering nothing (`bind:open` brings it back).
	const leaf = Kernel.render(el);
</script>

{@render (open ? leaf : undefined)?.(el, children, { alert })}
