import { untrack } from 'svelte';

// Implementation-only: shared by `Select.Query` and the menu trigger, never re-exported.

/**
 * Whether a query input is mounted for a selection popup, keyed by its Bond. A `Select.Query` in the
 * content is the combobox (APG editable combobox), so the trigger must then drop its select-only
 * combobox role, or the page exposes two. Reactive: the query registers after the trigger renders
 * (on the server the trigger has already been written, and the client corrects it once mounted).
 */
const queries = new WeakMap<object, { count: number }>();

function box(bond: object): { count: number } {
	let entry = queries.get(bond);
	if (!entry) {
		const created = $state({ count: 0 });
		queries.set(bond, (entry = created));
	}
	return entry;
}

/** Registers a query input at init; returns the release for teardown. */
export function attachQuery(bond: object): () => void {
	const entry = untrack(() => box(bond));
	untrack(() => entry.count++);
	return () => untrack(() => entry.count--);
}

export function hasQuery(bond: object): boolean {
	return box(bond).count > 0;
}
