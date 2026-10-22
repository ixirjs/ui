/**
 * Input's root and text control as plain functions — the ONE definition of what each does at init.
 *
 * `input-root.svelte` and `input-text-control.svelte` call these; the `ixir()` Vite plugin's fusion
 * calls the same recipes from one generated component per static `<Input.Root>` subtree
 * (`fuse.json`). The other controls stay components: inside a fused root they render from the call
 * site and read the root's Bond from context, as they always did. Every recipe runs during a
 * component's init: `Kernel.element` and the context reads need an owner.
 */
import { untrack } from 'svelte';
import type { Base } from '$ixirjs/ui/authoring';
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import { getPreset } from '$ixirjs/ui/preset/context.svelte';
import { simpleRecords } from '$ixirjs/ui/preset/simple-entry';
import type { Factory } from '$ixirjs/ui/types';
import { InputBond, InputContext, type InputStateProps } from './bond.svelte';
import { INPUT_FIELD_CLASS, useControl } from './shared';
import type { InputPresets, InputRootProps } from './types';

type Props = () => Record<string, unknown>;
/** A `bind:` handed to a recipe: the caller's read and write. */
type Binding<T> = readonly [get: () => T, set: (next: T) => void];

/** The root's own props, each read live through a thunk (an accessor literal is V8's slow path). */
export type InputRootInput = {
	readonly value: () => InputRootProps['value'];
	readonly checked: () => boolean | undefined;
	readonly files: () => InputRootProps['files'];
	readonly presets: () => InputPresets | undefined;
	readonly as: () => string | undefined;
	readonly base: () => Base | undefined;
	readonly initial: () => InputRootProps['initial'];
	readonly enter: () => InputRootProps['enter'];
	readonly exit: () => InputRootProps['exit'];
	readonly animate: () => InputRootProps['animate'];
	/** Read once, at init, by design. */
	readonly factory?: Factory<InputBond> | ((props: InputStateProps) => InputBond) | undefined;
	/** The shipped root's `$bindable` writes; a fused root has none. */
	readonly write?:
		| {
				value: (next: InputStateProps['value']) => void;
				checked: (next: boolean | undefined) => void;
				files: (next: File[]) => void;
		  }
		| undefined;
};

/**
 * Builds and shares the field's Bond, then the root element. `rest` carries the consumer's `class`
 * and `preset` too: the Kernel interprets both.
 */
export function inputRoot(id: string, input: InputRootInput, rest: Props) {
	// Props the Bond writes back: each follows the caller's value until written, as an unbound prop
	// does; the shipped root also writes its `$bindable`.
	let value = $derived(input.value());
	let checked = $derived(input.checked());
	let files = $derived(input.files() ?? []);
	const bondProps: InputStateProps = {
		get id() {
			return id;
		},
		get value() {
			return value as InputStateProps['value'];
		},
		set value(v) {
			value = v;
			input.write?.value(v);
		},
		get checked() {
			return checked;
		},
		set checked(v) {
			checked = v;
			input.write?.checked(v);
		},
		get files() {
			return files as InputStateProps['files'];
		},
		set files(v) {
			if (v === files) return;
			files = v ?? [];
			input.write?.files(files as File[]);
		},
		get presets() {
			return input.presets();
		}
	};
	const build = input.factory;
	const bond = InputContext.share(build ? build(bondProps) : InputBond.create(bondProps));

	// `variantProps` is only worth declaring when something can select on it: declaring it at all
	// takes the root off the Kernel's static lane. Variants come from the `input` preset record or a
	// consumer-local `variants` prop; a renamed `preset` or a function entry the Kernel cannot read
	// statically might carry either, so those keep it. Read once at init, like the lane decision.
	const selectsVariants = untrack(() => {
		const props = rest();
		if (props.preset !== undefined || 'variants' in props) return true;
		const entry = getPreset('input');
		const record = typeof entry === 'function' ? simpleRecords.get(entry) : entry;
		if (entry !== undefined && record === undefined) return true;
		return !!(record?.variants || record?.compounds);
	});

	// Dispatches: the root keeps `as`, `base` and transitions.
	const el = Kernel.element(rest, {
		preset: 'input',
		class:
			'text-foreground bg-input relative flex h-10 w-auto items-center overflow-hidden rounded-md border',
		state: bond,
		// The Bond's props select preset variants without reaching the DOM. Raw `value`/`checked`/
		// `files`, unchanged: a theme's variants may already key on them.
		...(selectsVariants && { variantProps: () => ({ value, checked, files }) }),
		as: input.as,
		base: input.base,
		layer: () => bond.props.presets?.root,
		motion: () => {
			const [initial, enter, exit, animate] = [
				input.initial(),
				input.enter(),
				input.exit(),
				input.animate()
			];
			return initial || enter || exit || animate ? { initial, enter, exit, animate } : undefined;
		},
		attrs: () => ({ id: bond.rootId, role: 'group' })
	});
	return { bond, el, leaf: Kernel.render(el), args: { input: bond } };
}

/** The text control's own props: rendered by the recipe, kept out of the Kernel's. */
const TEXT_OWN = new Set([
	'value',
	'class',
	'placeholder',
	'disabled',
	'readonly',
	'type',
	'preset',
	'onchange',
	'oninput',
	'onvaluechange'
]);

/**
 * The text control IS its `<input>`: a literal part. Returns `{ attrs }`, everything the element
 * takes, in the order the shipped part always wrote it. `value` is an attribute, not a binding:
 * the input handler is the sole writer, through `bindings.value` when the caller bound it.
 */
export function inputTextControl(
	rest: Props,
	bond: InputBond | undefined = InputContext.get(),
	bindings?: { value?: Binding<string> }
) {
	const bind = bindings?.value;
	let value = $derived(((bind ? bind[0]() : rest().value) as string | undefined) ?? '');
	const write = (next: string) => {
		value = next;
		bind?.[1](next);
	};
	const own = <T>(key: string, fallback: T) => (rest()[key] as T | undefined) ?? fallback;
	const others = () => {
		const all = rest();
		const out: Record<string, unknown> = {};
		for (const key in all) if (!TEXT_OWN.has(key)) out[key] = all[key];
		return out;
	};

	const control = useControl({
		preset: () => own('preset', 'input.text'),
		restProps: others,
		class: () => own('class', ''),
		variantProps: () => ({
			disabled: own('disabled', false),
			readonly: own('readonly', false),
			type: own('type', 'text')
		}),
		type: () => own('type', 'text'),
		base: INPUT_FIELD_CLASS,
		bond
	});
	function oninput(event: Event) {
		const props = rest();
		control.handleInput(
			props.oninput as ((event: Event) => void) | undefined,
			props.onvaluechange as Parameters<typeof control.handleInput>[1],
			write
		)(event);
	}

	return {
		get attrs(): Record<string, unknown> {
			return {
				value,
				type: own('type', 'text'),
				placeholder: own('placeholder', ''),
				disabled: own('disabled', false),
				readonly: own('readonly', false),
				class: control.class,
				...control.attrs,
				onchange: rest().onchange,
				oninput
			};
		}
	};
}
