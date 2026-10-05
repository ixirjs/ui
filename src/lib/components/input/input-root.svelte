<script lang="ts">
	import { untrack } from 'svelte';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { getPreset } from '$ixirjs/ui/preset/context.svelte';
	import { simpleRecords } from '$ixirjs/ui/preset/simple-entry';
	import { InputBond, InputContext, type InputStateProps } from './bond.svelte';
	import type { InputRootProps } from './types';

	const ID = $props.id();

	let {
		class: klass = '',
		value,
		checked = undefined,
		files = [],
		preset = undefined,
		as = undefined,
		base = undefined,
		initial = undefined,
		enter = undefined,
		exit = undefined,
		animate = undefined,
		children = undefined,
		factory = undefined,
		presets = undefined,
		...restProps
	}: InputRootProps = $props();

	// Live props: the Bond reads and writes through these accessors, so the HTML-input prop shapes
	// bridge to the bond's domain props where they are used.
	const bondProps: InputStateProps = {
		get id() {
			return ID;
		},
		get value() {
			return value as InputStateProps['value'];
		},
		set value(v) {
			value = v as typeof value;
		},
		get checked() {
			return checked;
		},
		set checked(v) {
			checked = v;
		},
		get files() {
			return files as InputStateProps['files'];
		},
		set files(v) {
			if (v !== files) files = v ?? [];
		},
		get presets() {
			return presets;
		}
	};
	// `factory` is read once, at init, by design.
	const build = untrack(() => factory);
	const bond = InputContext.share(build ? build(bondProps) : InputBond.create(bondProps));
	export const getBond = () => bond;

	// `variantProps` is only worth declaring when something can select on it: declaring it at all
	// takes the root off the Kernel's static lane. Variants come from the `input` preset record or a
	// consumer-local `variants` prop; a renamed `preset` or a function entry the Kernel cannot read
	// statically might carry either, so those keep it. Read once at init, like the lane decision.
	const selectsVariants = untrack(() => {
		if (preset !== undefined || 'variants' in restProps) return true;
		const entry = getPreset('input');
		const record = typeof entry === 'function' ? simpleRecords.get(entry) : entry;
		if (entry !== undefined && record === undefined) return true;
		return !!(record?.variants || record?.compounds);
	});

	// Dispatches: the root keeps `as`, `base` and transitions.
	const root = Kernel.element(() => ({ ...restProps, class: klass, preset }), {
		preset: 'input',
		class:
			'text-foreground bg-input relative flex h-10 w-auto items-center overflow-hidden rounded-md border',
		state: bond,
		// The Bond's props select preset variants without reaching the DOM. Raw `value`/`checked`/
		// `files`, unchanged: a theme's variants may already key on them.
		...(selectsVariants && { variantProps: () => ({ value, checked, files }) }),
		as: () => as,
		base: () => base,
		layer: () => presets?.root,
		motion: () =>
			initial || enter || exit || animate ? { initial, enter, exit, animate } : undefined,
		attrs: () => ({ id: bond.rootId, role: 'group' })
	});
	const leaf = Kernel.render(root);
</script>

{@render leaf(root, children, { input: bond })}
