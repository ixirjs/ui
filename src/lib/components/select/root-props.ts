import type { StateChangeCallback } from '$ixirjs/ui/types';
import type { SelectStateProps } from './bond.svelte';

// Implementation-only: imported by the Select and Combobox root components, never re-exported, so it
// stays off the published declaration surface.

/** A selection root's two-way bindables, as live accessors over its `$bindable` locals. */
export interface SelectionBindables {
	readonly open: boolean;
	value: unknown;
	values: unknown[] | undefined;
	label: string | undefined;
	labels: string[] | undefined;
	query: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RootCallback = StateChangeCallback<any, any> | undefined;

/** Everything else a selection root takes, read live through its rest props (`() => rest`). */
export interface SelectionRootInput {
	multiple?: boolean | undefined;
	disabled?: boolean | undefined;
	placements?: string[] | undefined;
	placement?: string | undefined;
	offset?: number | undefined;
	keys?: string[] | undefined;
	options?: readonly unknown[] | undefined;
	optionValue?: ((option: never, index: number) => string) | undefined;
	optionLabel?: ((option: never, index: number) => string) | undefined;
	presets?: SelectStateProps['presets'];
	onvaluechange?: RootCallback;
	onvalueschange?: RootCallback;
	onquerychange?: RootCallback;
}

const DEFAULT_PLACEMENTS = ['bottom-start', 'bottom-end', 'top-start', 'top-end'];

const valuesEqual = (left: readonly unknown[], right: readonly unknown[]) =>
	left.length === right.length && left.every((item, index) => Object.is(item, right[index]));

/**
 * The live props both selection roots build, in one place: the prop defaults, and the controlled
 * seam. A write the Bond makes lands on the bindable and reports once; a write the PARENT makes
 * never passes through here, so a re-render of the owner cannot echo back as a change callback.
 *
 * In single mode an `undefined` `value` is no selection; so is `null`, unless `nullIsValue` (Select,
 * whose options may carry a `null` value — Combobox treats it as empty).
 */
export function selectionRootProps(
	id: string,
	props: () => SelectionRootInput,
	bound: SelectionBindables,
	bond: () => unknown,
	{ nullIsValue = false }: { nullIsValue?: boolean } = {}
): SelectStateProps {
	const selected = () => {
		const { value } = bound;
		if (props().multiple) return bound.values ?? [];
		return value === undefined || (value === null && !nullIsValue) ? [] : [value];
	};
	return {
		get id() {
			return id;
		},
		get open() {
			return bound.open;
		},
		get disabled() {
			return props().disabled ?? false;
		},
		get multiple() {
			return props().multiple ?? false;
		},
		get placement() {
			return (props().placement ?? 'bottom-start') as SelectStateProps['placement'];
		},
		get placements() {
			return (props().placements ?? DEFAULT_PLACEMENTS) as SelectStateProps['placements'];
		},
		get offset() {
			return props().offset ?? 1;
		},
		get position() {
			return 'absolute' as const;
		},
		get keys() {
			return props().keys ?? [];
		},
		get options() {
			return props().options;
		},
		get optionValue() {
			return props().optionValue;
		},
		get optionLabel() {
			return props().optionLabel;
		},
		get presets() {
			return props().presets;
		},
		get values() {
			return selected() as string[];
		},
		set values(next: string[]) {
			if (valuesEqual(next, selected())) return;
			bound.values = next;
			bound.value = next[0];
			if (props().multiple) props().onvalueschange?.(next, { bond: bond() });
			else props().onvaluechange?.(next[0], { bond: bond() });
		},
		get label() {
			return bound.label;
		},
		set label(next: string | undefined) {
			bound.label = next;
		},
		get labels() {
			return bound.labels;
		},
		set labels(next: string[] | undefined) {
			bound.labels = next;
		},
		get query() {
			return bound.query;
		},
		set query(next: string) {
			if (next === bound.query) return;
			bound.query = next;
			props().onquerychange?.(next, { bond: bond() });
		}
	};
}
