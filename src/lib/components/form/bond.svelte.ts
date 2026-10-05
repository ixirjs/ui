/**
 * Form's shared object — a plain state class on the redesigned `Kernel`.
 *
 * Same surface the family always had (`{ form }`, `getBond`, `factory`, `validate`, `fields`,
 * `values`, `errors`), none of the runtime. Fields register at their root's init in document order.
 */
import type { FieldBond } from './field/bond.svelte';
import { SvelteMap } from 'svelte/reactivity';
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import {
	createValidation,
	isPromise,
	type ValidationError,
	type ValidationModel,
	type ValidationResult
} from '$ixirjs/ui/capability';
import {
	flattenErrorRecord,
	groupErrorsByPath,
	normalizePath,
	parsePath,
	setByPath,
	standardSchemaSource,
	type ErrorRecord,
	type StandardSchemaV1,
	type ValidationSource
} from '$ixirjs/ui/validation';

/**
 * When a field re-checks itself.
 *
 * - `submit` — only when the form is submitted.
 * - `blur` — when the field loses focus, and on submit.
 * - `input` — on every keystroke.
 * - `touched` — on blur and submit, then on every keystroke *once the field has been visited*, so
 *   an error clears as the user fixes it but never appears before they have been there. The default.
 * - `manual` — never; the consumer calls `validate()`.
 */
export type ValidationMode = 'submit' | 'blur' | 'input' | 'touched' | 'manual';

export type FormProps<Extension extends Record<string, unknown> = Record<string, unknown>> = {
	id?: string | undefined;
	renderless?: boolean | undefined;
	/** Any Standard Schema — Zod, Valibot, ArkType, Effect. No adapter. */
	schema?: StandardSchemaV1 | undefined;
	/** An externally owned validation source, for state this form does not own. */
	source?: ValidationSource | undefined;
	/** An externally owned error bag, flat or nested. Superforms' `$errors` fits directly. */
	errors?: ErrorRecord | undefined;
	mode?: ValidationMode | undefined;
	extend?: Extension | undefined;
};

export const FormContext = Kernel.context<FormBond>('bond/form');

export class FormBond<Props extends FormProps = FormProps> {
	readonly name = 'form';
	readonly props: Props;
	/** Mounted fields in document order. */
	readonly items = new SvelteMap<string, FieldBond>();
	/** Form-level results only. Field-level results live on each `FieldBond`. */
	readonly validation: ValidationModel = createValidation({ run: () => this.#run() });

	#submitted = $state(false);

	// Indexed once per error-set change, so n fields asking `errorsFor` cost O(n + e), not O(n·e).
	#errorsByPath = $derived(groupErrorsByPath(this.errors));
	#schemaSource = $derived.by(() => {
		const schema = this.props.schema;
		return schema ? standardSchemaSource(schema) : undefined;
	});
	#isValidating = $derived(
		this.validation.isValidating || this.fields.some((field) => field.isValidating)
	);
	#values = $derived.by(() => {
		const owned = this.props.source?.values;
		if (owned) return owned;

		const values: Record<string, unknown> = {};
		for (const field of this.fields) {
			const name = field.props.name;
			if (name) setByPath(values, parsePath(name), field.value);
		}
		return values;
	});
	#allErrors = $derived([...this.errors, ...this.fields.flatMap((field) => field.ownErrors)]);
	#isDirty = $derived(this.fields.some((field) => field.isDirty));

	constructor(props: Props) {
		this.props = props;
	}

	static create(props: FormProps): FormBond {
		return new FormBond(props);
	}

	get id(): string {
		return this.props.id ?? 'form';
	}

	get mode(): ValidationMode {
		return this.props.mode ?? 'touched';
	}

	get isSubmitted(): boolean {
		return this.#submitted;
	}

	/** True only while a source drives submission itself (Superforms' `enhance`). */
	get isSubmitting(): boolean {
		return this.props.source?.isSubmitting ?? false;
	}

	get isValidating(): boolean {
		return this.#isValidating;
	}

	/**
	 * The form's values as a nested object, keyed by each field's `name`. A source that owns the
	 * values wins — when Superforms holds `$form`, that is the truth, not what the DOM last echoed.
	 */
	get values(): Record<string, unknown> {
		return this.#values;
	}

	/** Errors published by an external owner, as opposed to produced by `validate()`. */
	get pushedErrors(): readonly ValidationError[] {
		const fromRecord = flattenErrorRecord(this.props.errors);
		const fromSource = this.props.source?.errors ?? [];
		if (fromRecord.length === 0) return fromSource;
		return fromSource.length === 0 ? fromRecord : [...fromRecord, ...fromSource];
	}

	/** Form-level errors: everything not owned by an individual field's own schema. */
	get errors(): readonly ValidationError[] {
		const own = this.validation.errors;
		const pushed = this.pushedErrors;
		if (pushed.length === 0) return own;
		return own.length === 0 ? pushed : [...own, ...pushed];
	}

	/** Every error in the form, including each field's own. This is what `isValid` reads. */
	get allErrors(): readonly ValidationError[] {
		return this.#allErrors;
	}

	errorsFor(name: string | undefined): ValidationError[] {
		if (!name) return [];
		return this.#errorsByPath.get(normalizePath(name)) ?? [];
	}

	get isInvalid(): boolean {
		return this.allErrors.length > 0;
	}

	get isValid(): boolean {
		return !this.isInvalid;
	}

	get isTouched(): boolean {
		return this.fields.some((field) => field.isTouched);
	}

	get isDirty(): boolean {
		return this.#isDirty;
	}

	get fields(): FieldBond[] {
		// A getter, not a `$derived`: a class derived is owned by the root's effect and goes inert
		// (stale) once the form unmounts, and `fields` is read after teardown to prove release.
		return [...this.items.values()];
	}

	/** Registers a field; returns its release. */
	mountField(id: string, field: FieldBond): () => void {
		this.items.set(id, field);
		return () => this.items.delete(id);
	}

	unmountField(id: string): void {
		this.items.delete(id);
	}

	/** The form-level source only — no fan-out. What a single field's blur triggers. */
	validateSelf(): ValidationResult | Promise<ValidationResult> {
		return this.validation.validate();
	}

	/**
	 * Validate the form-level source *and* every field, then report the aggregate. Stays synchronous
	 * when nothing involved is async, so a Zod form never pays for a promise.
	 */
	validate(): ValidationResult | Promise<ValidationResult> {
		const outcomes = [this.validateSelf(), ...this.fields.map((field) => field.validate())];
		if (outcomes.some(isPromise)) return Promise.all(outcomes).then(() => this.#aggregate());
		return this.#aggregate();
	}

	markSubmitted(): void {
		this.#submitted = true;
		for (const field of this.fields) field.markTouched();
	}

	clear(): void {
		this.validation.clear();
		for (const field of this.fields) field.clear();
	}

	/** Clears errors *and* interaction state — the form is untouched again. */
	reset(): void {
		this.#submitted = false;
		this.clear();
		for (const field of this.fields) field.resetInteraction();
	}

	#aggregate(): ValidationResult {
		return { data: this.values, errors: this.allErrors };
	}

	#run(): ValidationResult | Promise<ValidationResult> {
		const { source } = this.props;
		const schema = this.#schemaSource;
		if (schema) return schema.validate!(this.values);
		if (source?.validate) return source.validate(this.values);
		return { errors: [] };
	}
}
