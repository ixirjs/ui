import type { Snippet } from 'svelte';
import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { PortalBond } from '$ixirjs/ui/components/portal/instance/bond.svelte';
import type { Factory } from '$ixirjs/ui/types';
import { LAYER_BASE, type LayerInput } from '$ixirjs/ui/components/portal/layering/elevation';
import type { OverlayLike } from '$ixirjs/ui/components/overlay/model.svelte';

export type PortalsStateProps = {
	id: string;
};

export type PortalsProps = {
	id: string;
	factory?: Factory<PortalsBond>;
	children?: Snippet<[{ portals: PortalsBond }]>;
};

type OverlayScope = PortalBond | undefined;

type OverlayStackEntry = {
	refs: number;
	bands: Map<LayerInput, Map<OverlayScope, number>>;
};

type RankTable = ReadonlyMap<LayerInput, ReadonlyMap<OverlayScope, number>>;

// One overlay's published ranks, per band and target portal. Replaced only when one of them moved.
class RankCell {
	table = $state.raw<RankTable | undefined>(undefined);
	// Created inside the read that first asked for it: Svelte does not track a signal in the
	// reaction that created it, so that reader follows `#unseen` until the cell's first write.
	unseen = false;
}

export const PortalsContext = Kernel.context<PortalsBond>('portals');

// The per-app-root registry: portals by id, named elevation bands, and the open-overlay stack
// that decides which overlay Escape and outside-press act on.
//
// It owns STRUCTURAL invariants only — enrollment lifecycle and clone-on-enroll idempotence. Prop
// semantics (an `order`/'z-index' without a `band`) are validated by the props' consumer,
// PortalSurface; the registry only ever sees resolved bands, never the raw props.
export class PortalsBond {
	readonly name = 'portals';
	readonly props: PortalsStateProps;
	#portals = new SvelteMap<string, PortalBond>();
	#bands = new SvelteMap<string, number>(Object.entries(LAYER_BASE));
	#overlayStack = new SvelteMap<OverlayLike, OverlayStackEntry>();
	// `$state.raw`: replaced on every membership change, never mutated in place. Reading it through
	// `isTopOverlay` tracks, so a call-time predicate and a derived render read agree.
	#topOverlay = $state.raw<OverlayLike | undefined>(undefined);
	// Weak: a surface reads its cell before it enrolls, and may outlive its enrollment.
	#ranks = new WeakMap<OverlayLike, RankCell>();
	#unseen = $state(0);

	constructor(props: PortalsStateProps) {
		this.props = props;
	}

	static create(props: PortalsStateProps): PortalsBond {
		return new PortalsBond(props);
	}

	/** @deprecated Use `PortalsContext.get()`. */
	static get(): PortalsBond | undefined {
		return PortalsContext.get();
	}

	get id() {
		return this.props.id;
	}

	getPortal(id: string): PortalBond | undefined {
		return this.#portals.get(id);
	}

	band(input: LayerInput): number {
		if (typeof input === 'number') return input;
		const base = this.#bands.get(input);
		if (base === undefined) {
			throw new Error(`[PortalsBond] Unknown layer band "${input}".`);
		}
		return base;
	}

	registerBand(name: string, base: number): number {
		this.#bands.set(name, base);
		return base;
	}

	registerPortal(id: string, portal: PortalBond): () => void {
		this.#portals.set(id, portal);
		return () => {
			if (this.#portals.get(id) === portal) this.#portals.delete(id);
		};
	}

	// Enroll an open overlay. Without a band it is escape-only and promoted to the top; with a
	// band it also ranks within that band per target portal, for elevation. Re-enrolling an
	// escape-only overlay moves it back to the top.
	enrollOverlay(
		overlay: OverlayLike,
		band?: LayerInput | undefined,
		scope?: OverlayScope
	): () => void {
		return untrack(() => {
			const current = this.#overlayStack.get(overlay);
			const entry = cloneOverlayEntry(current);
			entry.refs += 1;
			if (band !== undefined) incrementBandScope(entry.bands, band, scope);

			const shouldPromote = !current || (band === undefined && current.bands.size === 0);
			if (shouldPromote && current) this.#overlayStack.delete(overlay);
			this.#overlayStack.set(overlay, entry);
			if (shouldPromote) this.#topOverlay = overlay;
			this.#rerank();

			let active = true;
			return () => {
				if (!active) return;
				active = false;
				untrack(() => this.#removeOverlay(overlay, band, scope));
			};
		});
	}

	isTopOverlay(overlay: OverlayLike): boolean {
		return !this.#overlayStack.has(overlay) || this.#topOverlay === overlay;
	}

	// O(1) and reads only this overlay's own cell. Ranks are computed once per membership change
	// (`#rerank`) and written only where one moved, so enrolling a surface on top of n others
	// invalidates none of them. Reading the whole stack here instead made every open surface
	// subscribe to it: n open popovers mounting together cost O(n²) invalidations. A reader that
	// re-runs per enrollment should call this once untracked first (PortalSurface does, at init) so
	// the cell exists before its derived reads it; otherwise it also follows `#unseen` once.
	rankOf(overlay: OverlayLike, band: LayerInput, scope?: OverlayScope): number {
		let cell = this.#ranks.get(overlay);
		if (!cell) {
			this.#ranks.set(overlay, (cell = new RankCell()));
			cell.unseen = $effect.tracking();
		}
		if (cell.unseen) void this.#unseen;
		return cell.table?.get(band)?.get(scope) ?? 0;
	}

	resetOverlayStackForTest(): void {
		this.#overlayStack.clear();
		this.#topOverlay = undefined;
		this.#ranks = new WeakMap();
	}

	#removeOverlay(overlay: OverlayLike, band?: LayerInput | undefined, scope?: OverlayScope): void {
		const current = this.#overlayStack.get(overlay);
		if (!current) return;

		const entry = cloneOverlayEntry(current);
		entry.refs -= 1;
		if (band !== undefined) decrementBandScope(entry.bands, band, scope);

		if (entry.refs > 0) {
			this.#overlayStack.set(overlay, entry);
			// Still enrolled, but a band registration may have gone: the band's ranks move.
			if (band !== undefined) this.#rerank();
			return;
		}

		this.#overlayStack.delete(overlay);
		if (this.#topOverlay === overlay) this.#topOverlay = this.#lastOverlay();
		const dropped = this.#ranks.get(overlay);
		if (dropped) dropped.table = undefined;
		if (dropped?.unseen) {
			dropped.unseen = false;
			this.#unseen++;
		}
		this.#rerank();
	}

	// Flat-band bound (F2): a single band of N surfaces is dense, so a membership change renumbers
	// the band's ranks in O(stack size) plain work — the documented scale bound for this stack
	// (docs/architecture/portal.md §L1). Only an overlay whose ranks moved is written.
	#rerank(): void {
		const counts = new Map<LayerInput, Map<OverlayScope, number>>();
		const ranks: [LayerInput, OverlayScope, number][] = [];
		for (const [overlay, { bands }] of this.#overlayStack) {
			const cell = this.#ranks.get(overlay);
			const old = cell?.table;
			let same = (old?.size ?? 0) === bands.size;
			ranks.length = 0;
			for (const [band, scopes] of bands) {
				let counted = counts.get(band);
				if (!counted) counts.set(band, (counted = new Map()));
				const oldScopes = old?.get(band);
				if (oldScopes?.size !== scopes.size) same = false;
				for (const scope of scopes.keys()) {
					const rank = (counted.get(scope) ?? 0) + 1;
					counted.set(scope, rank);
					if (oldScopes?.get(scope) !== rank) same = false;
					ranks.push([band, scope, rank]);
				}
			}
			if (same) continue;
			if (cell?.unseen) {
				cell.unseen = false;
				this.#unseen++;
			}
			const table = new Map<LayerInput, Map<OverlayScope, number>>();
			for (const [band, scope, rank] of ranks) {
				let scoped = table.get(band);
				if (!scoped) table.set(band, (scoped = new Map()));
				scoped.set(scope, rank);
			}
			if (cell) cell.table = table;
			else this.#ranks.set(overlay, Object.assign(new RankCell(), { table }));
		}
	}

	#lastOverlay(): OverlayLike | undefined {
		let last: OverlayLike | undefined;
		for (const overlay of this.#overlayStack.keys()) last = overlay;
		return last;
	}
}

// Every enroll/remove clones the entry before mutating. Svelte may run an effect's cleanup after
// its body has already re-entered (or never run a superseded one), so ref-counting the live entry
// in place would double-decrement. The entry is small — a refs count plus one scope map per band —
// so the copy is cheaper than tracking dirty state.
function cloneOverlayEntry(entry: OverlayStackEntry | undefined): OverlayStackEntry {
	return {
		refs: entry?.refs ?? 0,
		bands: new Map(Array.from(entry?.bands ?? [], ([band, scopes]) => [band, new Map(scopes)]))
	};
}

function incrementBandScope(
	bands: Map<LayerInput, Map<OverlayScope, number>>,
	band: LayerInput,
	scope: OverlayScope
): void {
	const scopes = bands.get(band) ?? new Map<OverlayScope, number>();
	scopes.set(scope, (scopes.get(scope) ?? 0) + 1);
	bands.set(band, scopes);
}

function decrementBandScope(
	bands: Map<LayerInput, Map<OverlayScope, number>>,
	band: LayerInput,
	scope: OverlayScope
): void {
	const scopes = bands.get(band);
	if (!scopes) return;
	const refs = (scopes.get(scope) ?? 1) - 1;
	if (refs > 0) scopes.set(scope, refs);
	else scopes.delete(scope);
	if (scopes.size === 0) bands.delete(band);
}
