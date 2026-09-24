<script lang="ts" generics="T = string">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { RadioGroupBond, RadioGroupContext } from './bond.svelte';
	import type { RadioGroupProps } from './types';

	const ID = $props.id();

	let {
		disabled = false,
		readonly = false,
		required = false,
		name = undefined,
		value = $bindable(),
		onvaluechange = undefined,
		children = undefined,
		...restProps
	}: RadioGroupProps<T> = $props();

	// Live props: the Bond reads through these getters, and writes the selected value through the
	// setter — `select()` owns the callback order, so the write is not a separate commit.
	const bondProps = {
		get id() {
			return ID;
		},
		get value() {
			return value;
		},
		set value(next: T | undefined) {
			value = next;
		},
		get disabled() {
			return disabled;
		},
		get readonly() {
			return readonly;
		},
		get required() {
			return required;
		},
		// No default name: a generated one would submit a stray field. One tab stop and arrow keys
		// come from the group itself (`onkeydown` below, the radios' roving tabindex).
		get name() {
			return name;
		},
		get onvaluechange() {
			return onvaluechange;
		}
	};
	const bond = RadioGroupBond.create<T>(bondProps);
	RadioGroupContext.share(bond as RadioGroupBond<unknown>);
	export const getBond = () => bond;
	// Children mount before a parent's effects run: every radio that could hold the value has.
	$effect(() => bond.settle());

	const STEP: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

	// APG radio group: arrows move focus AND selection to the next/previous enabled radio, wrapping;
	// Left/Right swap under RTL. Radios are found in the DOM at keydown, so no radio reads a
	// group-wide list. A readonly radio cancels its own arrow keys first, which gates this.
	function onkeydown(event: KeyboardEvent) {
		if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
		let step = STEP[event.key];
		const target = event.target;
		if (!step || !(target instanceof HTMLInputElement) || target.type !== 'radio') return;
		const group = event.currentTarget as HTMLElement;
		const horizontal = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
		if (horizontal && getComputedStyle(group).direction === 'rtl') step = -step;

		const radios = Array.from(
			group.querySelectorAll<HTMLInputElement>('input[type="radio"]')
		).filter((radio) => radio.closest('[role="radiogroup"]') === group);
		const from = radios.indexOf(target);
		if (from < 0) return;
		event.preventDefault();
		const count = radios.length;
		for (let offset = 1; offset < count; offset++) {
			const next = radios[(((from + step * offset) % count) + count) % count]!;
			if (next.disabled) continue;
			next.focus();
			next.click();
			return;
		}
	}

	const el = Kernel.element(() => restProps, {
		preset: 'radio.group',
		class: 'flex flex-col gap-1',
		state: bond,
		attrs: () => ({
			role: 'radiogroup',
			'aria-disabled': disabled || undefined,
			'aria-readonly': readonly || undefined,
			'aria-required': required || undefined,
			onkeydown
		})
	});
</script>

<div {...el.attrs}>{@render children?.({})}</div>
