/**
 * Stack's shared object — a plain state class on the redesigned `Kernel`. Same surface
 * (`getBond`, `factory`, the z-order methods, `items`, `getZIndex`), none of the runtime.
 */
import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';

export type StackStateProps = {
	id?: string;
	value?: string | undefined;
};

export const StackContext = Kernel.context<StackBond>('bond/stack');

export class StackBond {
	readonly name = 'stack';
	readonly props: StackStateProps;
	// Membership stays indexed until the writable public `items` array escapes. Once handed out,
	// that array remains authoritative: callers may mutate it, retain snapshots, or edit its entries.
	// No new immutable-view contract or caller invalidation protocol is imposed.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	readonly #members = new Map<string, { id: string; index: number }>();
	#legacyOrder: { id: string; index: number }[] | undefined;
	#revision = $state(0);
	// Each item's z-index as its own per-key cell, so an item reads only its own value: `#order`
	// is replaced on every registration, and an item reading it re-ran on every sibling's
	// (`bench:growth` defect class). `SvelteMap.set` is equality-gated per key.
	readonly #z = new SvelteMap<string, number>();

	constructor(props: StackStateProps) {
		this.props = props;
		$effect(() => {
			const value = this.props.value;
			if (value) untrack(() => this.bringToFront(value));
		});
	}

	static create(props: StackStateProps): StackBond {
		return new StackBond(props);
	}

	get id(): string {
		return this.props.id ?? 'stack';
	}
	get rootId(): string {
		return Kernel.id(this.id, 'stack-root');
	}
	itemId(value: string): string {
		return Kernel.id(this.id, `stack-item-${value}`);
	}

	registerItem(value: string) {
		if (this.#legacyOrder === undefined) {
			if (this.#members.has(value)) return;
			const index = this.#members.size + 1;
			this.#members.set(value, { id: value, index });
			this.#z.set(value, index);
			this.#invalidate();
			return;
		}
		const order = this.#currentOrder();
		if (!order.find((item) => item.id === value)) {
			// Start z-index at 1 so items are always above the stacking context baseline
			this.#legacyOrder = [...order, { id: value, index: order.length + 1 }];
			this.#z.set(value, order.length + 1);
			this.#invalidate();
		}
	}

	// Filters the CURRENT order: the old version deferred a filter of a pre-`tick()` snapshot, so
	// several items unmounting in one flush each wrote back a list still holding the others.
	unregisterItem(value: string) {
		if (this.#legacyOrder === undefined) {
			if (!this.#members.delete(value)) return;
			this.#z.delete(value);
			this.#invalidate();
			return;
		}
		const order = this.#currentOrder();
		if (!order.some((i) => i.id === value)) return;
		this.#legacyOrder = order.filter((i) => i.id !== value);
		this.#z.delete(value);
		this.#invalidate();
	}

	#invalidate() {
		// Registration runs inside a child's effect: publishing must not subscribe that child.
		untrack(() => this.#revision++);
	}

	#currentOrder() {
		// Read the canonical array directly during teardown too: a derived can still hold a prior
		// flush's snapshot while several child cleanups are mutating membership synchronously.
		return this.#legacyOrder ?? Array.from(this.#members.values());
	}

	#commit(order: { id: string; index: number }[]) {
		if (this.#legacyOrder !== undefined) this.#legacyOrder = order;
		else {
			this.#members.clear();
			for (const item of order) this.#members.set(item.id, item);
		}
		this.#invalidate();
		for (const item of order) this.#z.set(item.id, item.index);
	}

	raise(value: string) {
		this.bringToFront(value);
	}

	#reorder(order: { id: string; index: number }[], compare: (a: string, b: string) => number) {
		const reordered = [...order]
			.sort((a, b) => compare(a.id, b.id) || a.index - b.index)
			.map((item, i) => ({ ...item, index: i + 1 }));
		this.#commit(reordered);
		// Update value to the new top item
		const topValue = reordered.at(-1)?.id;
		if (topValue) this.props.value = topValue;
	}

	bringToFront(value: string) {
		const order = this.#currentOrder();
		if (!order.find((item) => item.id === value)) return;
		this.#reorder(order, (a, b) => (a === value ? 1 : b === value ? -1 : 0));
	}

	sendToBack(value: string) {
		const order = this.#currentOrder();
		if (!order.find((item) => item.id === value)) return;
		this.#reorder(order, (a, b) => (a === value ? -1 : b === value ? 1 : 0));
	}

	#neighbor(value: string, offset: number) {
		const order = this.#currentOrder();
		if (!order.find((i) => i.id === value)) return undefined;
		const sorted = [...order].sort((a, b) => a.index - b.index);
		const neighbor = sorted[sorted.findIndex((i) => i.id === value) + offset];
		return neighbor ? { order, neighbor } : undefined;
	}

	bringForward(value: string) {
		const found = this.#neighbor(value, 1);
		if (!found) return;
		const { order, neighbor } = found;
		this.#reorder(order, (a, b) =>
			a === value && b === neighbor.id ? 1 : a === neighbor.id && b === value ? -1 : 0
		);
	}

	sendBackward(value: string) {
		const found = this.#neighbor(value, -1);
		if (!found) return;
		const { order, neighbor } = found;
		this.#reorder(order, (a, b) =>
			a === value && b === neighbor.id ? -1 : a === neighbor.id && b === value ? 1 : 0
		);
	}

	getZIndex(value: string): number {
		return this.#z.get(value) ?? 0;
	}

	get items() {
		void this.#revision;
		const order = this.#currentOrder();
		if (this.#legacyOrder === undefined) {
			this.#legacyOrder = order;
			this.#members.clear();
		}
		return order;
	}
}
