/**
 * RadioGroup's shared object — a plain state class on the redesigned `Kernel`.
 *
 * Same surface the family always had (`RadioGroupBond`, `getBond`, `select`), none of the runtime.
 * Radios register a handle at their init and are released on teardown; selection is the native
 * radio's. The group routes the checked-state callbacks in the order the family always fired them
 * (write, previous item, next item, group) and keeps the fallback tab stop — the first enabled
 * radio — for when nothing is checked. Arrow keys are the group element's (`radio-group.svelte`):
 * they query the DOM at keydown, so no radio reads a group-wide list.
 */
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { StateChangeCallback } from '$ixirjs/ui/types';

export type RadioCheckedChangeListener = (checked: boolean, event: Event) => void;

export type RadioGroupBondProps<T = string> = {
	id?: string | undefined;
	value: T | undefined;
	disabled: boolean;
	required: boolean;
	readonly: boolean;
	name?: string | undefined;
	onvaluechange?: StateChangeCallback<T> | undefined;
};

/** What a radio registers with its group: its live `value` and how to tell it its checked state moved. */
export interface RadioItemHandle<T = string> {
	readonly value: T | undefined;
	readonly notify: RadioCheckedChangeListener;
	/** Whether the radio is disabled; a disabled radio is never the fallback tab stop. */
	readonly isDisabled?: boolean | undefined;
}

export const RadioGroupContext = Kernel.context<RadioGroupBond<unknown>>('radio-group');

export class RadioGroupBond<T = string> {
	readonly name = 'radio-group';
	readonly props: RadioGroupBondProps<T>;
	/** Mounted radios in document order. A `Set`: the handle reads `value` live, so nothing keys on it. */
	readonly items = new Set<RadioItemHandle<T>>();
	/** The fallback tab stop — the first enabled radio — written only when it changes. */
	#first = $state.raw<RadioItemHandle<T> | null>(null);
	/** The checked radio, while it is mounted and enabled. */
	#held = $state.raw<RadioItemHandle<T> | null>(null);
	#holder: RadioItemHandle<T> | null = null;
	#settled = $state(false);

	constructor(props: RadioGroupBondProps<T>) {
		this.props = props;
	}

	static create<T = string>(props: RadioGroupBondProps<T>): RadioGroupBond<T> {
		return new RadioGroupBond<T>(props);
	}

	get id(): string {
		return this.props.id ?? 'radio-group';
	}

	/**
	 * Whether `item` holds the group's one tab stop: the checked radio when it is mounted and
	 * enabled, else the first enabled one — so a value no enabled radio holds (`null`, `''`, an
	 * unknown one, a disabled radio's) never leaves the group without a stop. Reads two
	 * equality-gated cells, never `items`. Until the group has mounted (SSR, first client pass)
	 * a later sibling may still claim the value, so the value keeps the stop meanwhile.
	 */
	isTabStop(item: RadioItemHandle<T>): boolean {
		if (this.#held !== null) return this.#held === item;
		const value = this.props.value;
		if (!this.#settled && value !== undefined)
			return !item.isDisabled && Object.is(item.value, value);
		return this.#first === item;
	}

	/** Whether a mounted, enabled radio holds the group's value. */
	get isHeld(): boolean {
		return this.#held !== null;
	}

	/**
	 * Called by a radio while it is checked and enabled; the returned release runs when it stops
	 * being either. One radio holds at a time, so the cell flips O(1) times per selection.
	 */
	hold(item: RadioItemHandle<T>): () => void {
		this.#held = this.#holder = item;
		return () => {
			// Compared against a plain mirror: a teardown reads `$state` as it was before the change.
			if (this.#holder === item) this.#held = this.#holder = null;
		};
	}

	/** Called by the group once its radios have mounted: an unheld value now falls back to `#first`. */
	settle(): void {
		this.#settled = true;
	}

	attachItem(item: RadioItemHandle<T>): () => void {
		this.items.add(item);
		if (this.#first === null && !item.isDisabled) this.#first = item;
		return () => {
			this.items.delete(item);
			if (this.#first === item) this.#first = this.#firstEnabled();
		};
	}

	#firstEnabled(): RadioItemHandle<T> | null {
		for (const item of this.items) if (!item.isDisabled) return item;
		return null;
	}

	select(nextValue: T, event: Event, source?: RadioCheckedChangeListener): boolean {
		if (Object.is(this.props.value, nextValue)) return false;
		const previousValue = this.props.value;
		this.props.value = nextValue;
		if (previousValue !== undefined) this.#notify(previousValue, false, event);
		if (!this.#notify(nextValue, true, event, source)) source?.(true, event);
		this.props.onvaluechange?.(nextValue, { event });
		return true;
	}

	#notify(
		itemValue: T,
		checked: boolean,
		event: Event,
		source?: RadioCheckedChangeListener
	): boolean {
		let sourceNotified = false;
		for (const item of this.items) {
			if (item.value === undefined || !Object.is(item.value, itemValue)) continue;
			item.notify(checked, event);
			if (item.notify === source) sourceNotified = true;
		}
		return sourceNotified;
	}
}
