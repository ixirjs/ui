// Implementation-only: shared by the menu trigger and content, never re-exported.

/**
 * The edge an arrow-key open lands on (APG menu button: ArrowDown → first item, ArrowUp → last).
 * The trigger opens before any item has registered, so it stages the edge here and the content
 * applies it once it mounts. Keyed by the menu's Bond; consumed on read.
 */
const landing = new WeakMap<object, 'first' | 'last'>();

export function stageLanding(bond: object, edge: 'first' | 'last'): void {
	landing.set(bond, edge);
}

export function takeLanding(bond: object): 'first' | 'last' {
	const edge = landing.get(bond) ?? 'first';
	landing.delete(bond);
	return edge;
}
