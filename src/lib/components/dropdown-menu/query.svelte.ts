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

/** What an editable combobox input reads off its popup Bond. Structural: Select and Combobox both fit. */
interface ComboboxSource {
	readonly roving: { readonly activeId: string | null };
	readonly isDisabled: boolean;
	readonly isOpen: boolean;
	partId(part: 'content'): string | undefined;
	itemDomId(id: string): string;
}

/**
 * The APG editable-combobox attributes for the text input of `Select.Query` and `Combobox.Control`.
 * Call it inside the part's `$derived`: every read happens there, so the derived tracks them.
 */
export function editableComboboxAttrs(bond: ComboboxSource, id: string) {
	const active = bond.roving.activeId;
	const isDisabled = bond.isDisabled;
	return {
		id,
		role: 'combobox',
		'aria-autocomplete': 'list' as const,
		'aria-expanded': bond.isOpen,
		'aria-controls': bond.partId('content'),
		'aria-activedescendant': active === null ? undefined : bond.itemDomId(active),
		'aria-disabled': isDisabled,
		disabled: isDisabled || undefined,
		tabindex: isDisabled ? -1 : 0
	};
}
