/**
 * Field's parts as plain functions — the ONE definition of what each part does at init.
 *
 * Each `field-*.svelte` calls its recipe and renders the result; the `ixir()` Vite plugin's fusion
 * calls the same recipes from one generated component per static `<Field.Root>` subtree
 * (`fuse.json`). Every part dispatches (`as`/`base` stay available), so each recipe returns
 * `{ el, leaf, args }` — the element, its render leaf (bound once here, so `{@render leaf(…)}`
 * stays a direct call) and the snippet argument; the error adds `open`, its gate. Every recipe
 * runs during a component's init: `Kernel.element`, context and `$effect` need an owner.
 */
import { untrack } from 'svelte';
import type { Base } from '$ixirjs/ui/authoring';
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { StateChangeContext } from '$ixirjs/ui/types';
import type { FieldControlChangeDetails, FieldRootProps } from '$ixirjs/ui/components/form/types';
import { FieldBond, FieldContext } from './bond.svelte';

type Props = () => Record<string, unknown>;
/** A `bind:` handed to a recipe: the caller's read and write. */
type Binding<T> = readonly [get: () => T, set: (next: T) => void];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Handler = ((...args: any[]) => void) | undefined;

// One shared empty list rather than a fresh `[]` per keystroke; frozen so no reader can grow it.
// Never written back to the consumer's `bind:files`, which stays a list they own.
const EMPTY_FILES = Object.freeze([]) as unknown as File[];

/** `rest()` without `keys`: the props a part reads itself, which must not reach the Kernel too. */
const without = (rest: Props, keys: ReadonlySet<string>) => () => {
	const all = rest();
	const out: Record<string, unknown> = {};
	for (const key in all) if (!keys.has(key)) out[key] = all[key];
	return out;
};

/**
 * A prop a part writes: the shipped part's own `$bindable` (`given`), else — fused, unbound — a
 * local cell that follows `read` until written, as an unbound prop does. Only the fused path pays
 * for the cell.
 */
function cell<T>(read: () => T, given?: Binding<T>): Binding<T> {
	if (given) return given;
	let local = $derived(read());
	return [() => local, (next) => (local = next)];
}

/** The field a part belongs to — the Root's shared Bond, or a thrown usage error. */
const fieldBond = (part: string) =>
	FieldContext.getOrThrow(`<Field.${part} /> must be used within a <Field.Root />`);

/** The root's own props, each read live through a thunk. */
export type FieldRootInput = {
	readonly value: () => unknown;
	readonly as: () => FieldRootProps['as'];
	readonly base: () => Base | undefined;
	readonly name: () => string | undefined;
	readonly disabled: () => boolean | undefined;
	readonly readonly: () => boolean | undefined;
	readonly required: () => boolean | undefined;
	readonly schema: () => FieldRootProps['schema'];
	readonly mode: () => FieldRootProps['mode'];
	readonly extend: () => Record<string, unknown> | undefined;
	readonly presets: () => FieldRootProps['presets'];
	/** Read once, at init, by design. */
	readonly factory?: FieldRootProps['factory'] | undefined;
	/** The shipped root's prop writes (`value` is `$bindable`, `name` local); a fused root has none. */
	readonly write?:
		| { value: (next: unknown) => void; name: (next: string | undefined) => void }
		| undefined;
};

/** Builds, shares and registers the field's Bond (document order), then the root element. */
export function fieldRoot(id: string, input: FieldRootInput, rest: Props) {
	const [value, setValue] = cell(input.value, input.write && [input.value, input.write.value]);
	const [name, setName] = cell(input.name, input.write && [input.name, input.write.name]);
	const disabled = () => input.disabled() ?? false;
	const readonly = () => input.readonly() ?? false;
	const required = () => input.required() ?? false;
	// The prop's `{}` fallback, one per field and only when needed, as the shipped default was.
	let noExtend: Record<string, unknown> | undefined;

	// The control writes the parsed shapes here; the root owns only `value`.
	let files = $state<File[] | undefined>();
	let date = $state<Date | null | undefined>();
	let number = $state<number | undefined>();
	let checked = $state<boolean | undefined>();

	// Live props: read through getters wherever the Bond needs them; the control writes back.
	const bondProps = {
		get id() {
			return id;
		},
		get name() {
			return name();
		},
		set name(next: string | undefined) {
			setName(next);
		},
		get value() {
			return value();
		},
		set value(next: unknown) {
			setValue(next);
		},
		get files() {
			return files;
		},
		set files(next: File[] | undefined) {
			files = next;
		},
		get date() {
			return date;
		},
		set date(next: Date | null | undefined) {
			date = next;
		},
		get number() {
			return number;
		},
		set number(next: number | undefined) {
			number = next;
		},
		get checked() {
			return checked;
		},
		set checked(next: boolean | undefined) {
			checked = next;
		},
		get disabled() {
			return disabled();
		},
		get readonly() {
			return readonly();
		},
		get required() {
			return required();
		},
		get schema() {
			return input.schema();
		},
		get mode() {
			return input.mode();
		},
		get extend() {
			return input.extend() ?? (noExtend ??= {});
		},
		get presets() {
			return input.presets();
		}
	};
	const build = input.factory;
	const bond = FieldContext.share(
		build
			? (build as (props: typeof bondProps) => FieldBond)(bondProps)
			: FieldBond.create(bondProps)
	);
	// Registered with the form at init — document order — and released on teardown.
	const detach = bond.form?.mountField(bond.id, bond);
	$effect(() => detach);

	const el = Kernel.element(rest, {
		preset: 'field',
		class: 'flex flex-col',
		state: bond,
		as: input.as,
		base: input.base,
		layer: () => bondProps.presets?.root,
		// Bond state is not markup: only these select preset variants, and none reach the DOM.
		variantProps: () => ({ disabled: disabled(), readonly: readonly(), required: required() }),
		// The group is named by the label; the description and the error state belong to the control
		// alone, so a screen reader entering the group does not read the helper text twice.
		attrs: () => ({ id: bond.rootId, role: 'group', 'aria-labelledby': bond.labelId })
	});
	return { bond, el, leaf: Kernel.render(el), args: { field: bond } };
}

/** The label: writes its id so the root and the control can name it in `aria-labelledby`. */
export function fieldLabel(rest: Props, bond = fieldBond('Label')) {
	const id = Kernel.id(bond.id, 'field-label');
	bond.labelId = id;

	const el = Kernel.element(rest, {
		preset: 'field.label',
		class: 'border-border flex',
		state: bond,
		as: () => rest().as as string | undefined,
		base: () => rest().base as Base | undefined,
		layer: () => bond.props.presets?.label,
		attrs: () => ({ id, for: bond.controlId })
	});
	return { el, leaf: Kernel.render(el), args: { field: bond } };
}

/** The description: writes its id so the root and the control can name it in `aria-describedby`. */
export function fieldHelperText(rest: Props, bond = fieldBond('HelperText')) {
	const id = Kernel.id(bond.id, 'field-description');
	bond.descriptionId = id;

	const el = Kernel.element(rest, {
		preset: 'field.helper-text',
		class: 'border-border text-muted-foreground mt-1 text-xs',
		state: bond,
		as: () => (rest().as as string | undefined) ?? 'p',
		base: () => rest().base as Base | undefined,
		layer: () => bond.props.presets?.helperText,
		attrs: () => ({ id })
	});
	return { el, leaf: Kernel.render(el), args: { field: bond } };
}

const RENDER_OWN = new Set(['as', 'base']);

/**
 * The error: writes its id so the control (`aria-errormessage`, `aria-describedby`) can name it. It
 * reads it only while the field is invalid — exactly when this element renders, which is `open` —
 * so the reference never dangles.
 */
export function fieldError(
	rest: Props,
	bond = fieldBond('Error'),
	/** The shipped part's own `as`/`base`, kept out of `rest`; fused, both arrive in `rest`. */
	own?: () => { readonly as?: string | undefined; readonly base?: Base | undefined }
) {
	const as = own ? () => own().as : () => rest().as as string | undefined;
	const base = own ? () => own().base : () => rest().base as Base | undefined;
	const id = Kernel.id(bond.id, 'field-error');
	bond.errorId = id;

	const el = Kernel.element(own ? rest : without(rest, RENDER_OWN), {
		preset: 'field.error',
		class: 'border-border text-destructive mt-1 text-xs',
		state: bond,
		as: () => as() ?? 'p',
		base,
		layer: () => bond.props.presets?.error,
		// `role="alert"` is safe here because the element renders only while invalid, so the
		// announcement fires when the error appears, not on mount.
		attrs: () => ({
			id,
			'data-invalid': '',
			'data-validating': bond.isValidating ? '' : undefined,
			role: 'alert'
		})
	});

	// Rendering nothing while the field is valid is what keeps `aria-errormessage` honest.
	const isInvalid = $derived(bond.isInvalid);
	return { el, leaf: Kernel.render(el), args: { field: bond }, open: () => isInvalid };
}

/** The control's own props: read by the recipe, kept out of the Kernel's. */
const CONTROL_OWN = new Set([
	'as',
	'base',
	'value',
	'checked',
	'number',
	'date',
	'files',
	'oninput',
	'onchange',
	'onblur',
	'onvaluechange',
	'onnumberchange',
	'onfileschange',
	'ondatechange',
	'oncheckedchange'
]);

export type FieldControlBindings = {
	value?: Binding<unknown>;
	checked?: Binding<boolean>;
	number?: Binding<number | undefined>;
	date?: Binding<Date | null>;
	files?: Binding<File[] | null>;
};

/**
 * The control. Each value shape is a binding when the caller bound it (`bindings`), else the
 * caller's prop with the shipped default, held locally once written — as an unbound prop is.
 */
export function fieldControl(
	rest: Props,
	bond = FieldContext.getOrThrow('<Field.Control /> must be used within a <Field.Root />'),
	bindings?: FieldControlBindings,
	/**
	 * The shipped part's own props (`CONTROL_OWN` but the bindables), kept out of `rest`, whose
	 * bindings are its `$bindable`s. Fused, all of them arrive in `rest`, and a binding is the
	 * caller's, so the shipped defaults are applied here.
	 */
	own?: () => Readonly<Record<string, unknown>>
) {
	const pick = own ? (key: string) => own()[key] : (key: string) => rest()[key];
	const on = (key: string) => pick(key) as Handler;
	const fused = <T>(read: () => T, fallback: (v: T) => T, b?: Binding<T>): Binding<T> =>
		b ? [() => fallback(b[0]()), b[1]] : cell(() => fallback(read()));
	const same = <T>(v: T) => v;
	// The shipped `$bindable` defaults: a fallback replaces `undefined` only.
	const [getValue, setValue] = own
		? bindings!.value!
		: fused(() => rest().value, same, bindings?.value);
	const [getChecked, setChecked] = own
		? bindings!.checked!
		: fused(
				() => rest().checked as boolean,
				(c) => (c === undefined ? false : c),
				bindings?.checked
			);
	const [getNumber, setNumber] = own
		? bindings!.number!
		: fused(() => rest().number as number | undefined, same, bindings?.number);
	const [getDate, setDate] = own
		? bindings!.date!
		: fused(
				() => rest().date as Date | null,
				(d) => d ?? null,
				bindings?.date
			);
	const [getFiles, setFiles] = own
		? bindings!.files!
		: fused(() => rest().files as File[] | null, same, bindings?.files);

	// The control's id, written here so the label can name it in `for`.
	const id = Kernel.id(bond.id, 'field-control');
	bond.controlId = id;

	type IncomingContext = StateChangeContext<unknown> & Partial<FieldControlChangeDetails>;

	function commitBond() {
		bond.props.value = getValue();
		bond.props.files = getFiles() ?? EMPTY_FILES;
		bond.props.date = getDate();
		// Field.Control is type-agnostic; undefined means the active control has no numeric value.
		bond.props.number = getNumber() as number;
		bond.props.checked = getChecked();
		// Every semantic change handler funnels through here, so this is the one place the 'input'
		// trigger has to live. `validateOn` is a no-op unless the field's mode allows it.
		bond.validateOn('input');
	}

	function callbackContext(context: IncomingContext) {
		return {
			...context,
			bond,
			value: getValue(),
			files: getFiles() ?? EMPTY_FILES,
			date: getDate(),
			number: getNumber(),
			checked: getChecked()
		};
	}

	function applyContext(context: IncomingContext) {
		if ('files' in context) setFiles(context.files ?? []);
		if ('date' in context) setDate(context.date ?? null);
		if ('number' in context) setNumber(context.number);
		if ('checked' in context) setChecked(context.checked ?? false);
	}

	function handleInput(event: Event) {
		on('oninput')?.(event);
	}

	function handleChange(event: Event) {
		on('onchange')?.(event);
	}

	// The missing half of the trigger story: leaving a control is what marks it visited, which is
	// what the default 'touched' mode waits for before it will show anything.
	function handleBlur(event: FocusEvent) {
		bond.markTouched();
		bond.validateOn('blur');
		on('onblur')?.(event);
	}

	function handleValueChange(next: unknown, context: IncomingContext) {
		setValue(next);
		applyContext(context);
		commitBond();
		on('onvaluechange')?.(getValue(), callbackContext(context));
	}

	function handleNumberChange(next: number | undefined, context: IncomingContext) {
		setNumber(next);
		setValue('value' in context ? context.value : next);
		applyContext(context);
		commitBond();
		on('onnumberchange')?.(getNumber(), callbackContext(context));
	}

	function handleFilesChange(next: File[], context: IncomingContext) {
		setFiles(next);
		if ('value' in context) setValue(context.value);
		applyContext(context);
		commitBond();
		on('onfileschange')?.(getFiles() ?? EMPTY_FILES, callbackContext(context));
	}

	function handleDateChange(next: Date | null, context: IncomingContext) {
		setDate(next);
		if ('value' in context) setValue(context.value);
		applyContext(context);
		commitBond();
		on('ondatechange')?.(getDate(), callbackContext(context));
	}

	function handleCheckedChange(next: boolean, context: IncomingContext) {
		setChecked(next);
		setValue('value' in context ? context.value : next);
		applyContext(context);
		commitBond();
		on('oncheckedchange')?.(getChecked(), callbackContext(context));
	}

	// The ordinary control reaches a native leaf unless the consumer supplies `base`; the value
	// shapes and handlers travel as element props so a renderer receives them unchanged.
	// Read once at init, matching field-root's `factory` read: `class` must be a static string, and
	// the wrapper's own class must not land on a consumer-supplied `base` (e.g. Input.Control).
	const hasBase = untrack(() => pick('base') !== undefined);
	const others = own ? rest : without(rest, CONTROL_OWN);

	const el = Kernel.element(
		() => {
			const files = getFiles();
			return {
				...others(),
				value: getValue(),
				checked: getChecked(),
				number: getNumber(),
				date: getDate(),
				...(files === undefined ? {} : { files }),
				name: bond.props.name,
				oninput: handleInput,
				onchange: handleChange,
				onblur: handleBlur,
				onvaluechange: handleValueChange,
				onnumberchange: handleNumberChange,
				onfileschange: handleFilesChange,
				ondatechange: handleDateChange,
				oncheckedchange: handleCheckedChange
			};
		},
		{
			preset: 'field.control',
			class: hasBase ? '' : 'border-border flex items-center',
			state: bond,
			as: () => pick('as') as string | undefined,
			base: () => pick('base') as Base | undefined,
			layer: () => bond.props.presets?.control,
			attrs: () => {
				const disabled = bond.props.disabled;
				const readonly = bond.props.readonly;
				const required = bond.props.required ?? false;
				const invalid = bond.isInvalid;
				// The helper text always; the error only while it is on the page (`aria-errormessage`
				// alone is not announced by every screen reader, so it is described as well).
				const errorId = invalid ? bond.errorId : undefined;
				const describedBy = [bond.descriptionId, errorId].filter(Boolean).join(' ') || undefined;
				return {
					id,
					'aria-labelledby': bond.labelId,
					'aria-describedby': describedBy,
					disabled: disabled || undefined,
					'data-disabled': disabled ? '' : undefined,
					'aria-disabled': disabled ? 'true' : 'false',
					readonly: readonly || undefined,
					'data-readonly': readonly ? '' : undefined,
					'aria-readonly': readonly ? 'true' : 'false',
					required: required || undefined,
					'data-required': required ? '' : undefined,
					// No meaningful "false": an optional control does not advertise the attribute.
					'aria-required': required ? 'true' : undefined,
					'data-invalid': invalid ? '' : undefined,
					'aria-invalid': invalid ? 'true' : 'false',
					'data-touched': bond.isTouched ? '' : undefined,
					'data-dirty': bond.isDirty ? '' : undefined,
					'data-validating': bond.isValidating ? '' : undefined,
					// Points at the error text only while it is actually on the page.
					'aria-errormessage': errorId
				};
			}
		}
	);
	return { el, leaf: Kernel.render(el), args: { field: bond } };
}
