import { DEV } from 'esm-env';
import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import {
	PortalsContext,
	type PortalsBond
} from '$ixirjs/ui/components/portal/registry/bond.svelte';
import {
	LAYER_BASE,
	resolveZIndexOffset,
	type LayerInput,
	type LayerRelation,
	type ZIndexInput
} from '$ixirjs/ui/components/portal/layering/elevation';

export type PortalBondProps = {
	id: string;
};

export type PortalStateProps = PortalBondProps;

export type PortalElevationEntry = {
	band: LayerInput;
	relation?: LayerRelation | undefined;
	rank?: number | undefined;
	'z-index'?: ZIndexInput | undefined;
};

export const PortalContext = Kernel.context<PortalBond>('portal');

// One portal: a teleport sink (its Inner, once mounted), local layer anchors, and elevation
// resolution against the registry's bands.
export class PortalBond {
	readonly name = 'portal';
	readonly props: PortalBondProps;
	/**
	 * The Inner element — teleport sink and floating-ui boundary — written by Inner on mount.
	 * MUST stay `$state`: transition effects track the sink and wake when a late sink lands, and a
	 * derived render read re-runs on readiness. A plain field would resolve mount order once and
	 * freeze it (the C4 reactivity contract, docs/architecture/portal.md §L2).
	 */
	#sink = $state<HTMLElement>();
	#sinkWaiters = new Set<(node: HTMLElement) => void>();

	get sink(): HTMLElement | undefined {
		return this.#sink;
	}

	set sink(node: HTMLElement | undefined) {
		this.#sink = node;
		if (!node) return;
		const waiters = [...this.#sinkWaiters];
		this.#sinkWaiters.clear();
		for (const resolve of waiters) resolve(node);
	}

	/** Sink availability, including assignments through the public sink property. */
	get sinkReady(): boolean {
		return this.#sink !== undefined;
	}
	#anchors = new SvelteMap<string, () => number>();
	#portals: PortalsBond | undefined;

	constructor(
		props: PortalBondProps,
		portals: PortalsBond | undefined = PortalsContext.getOptional()
	) {
		this.props = props;
		this.#portals = portals;
	}

	static create(props: PortalBondProps): PortalBond {
		return new PortalBond(props);
	}

	static get(): PortalBond | undefined {
		return PortalContext.get();
	}

	/** Publishes this portal as the ambient one for its subtree. */
	share(): this {
		PortalContext.share(this);
		return this;
	}

	get id(): string {
		return this.props.id;
	}

	/** Alias of `sinkElement` for the floating-ui boundary role. Prefer `sinkElement` so the
	 * element keeps exactly one spelling. */
	get boundaryElement(): HTMLElement | undefined {
		return this.sinkElement;
	}

	/** The canonical name for the Inner element. It serves two roles — teleport sink and
	 * floating-ui boundary — so `boundaryElement` aliases it for the floating role. */
	get sinkElement(): HTMLElement | undefined {
		return this.sink;
	}

	/** Called by Portal.Inner when its element is captured: marks the sink ready and drains waiters. */
	setSink(node: HTMLElement): void {
		this.sink = node;
	}

	/** Called by Portal.Inner when its element unmounts: clears the sink and its readiness. */
	clearSink(node: HTMLElement): void {
		if (this.sink !== node) return;
		this.sink = undefined;
	}

	/**
	 * Resolves with the captured sink — immediately when ready, otherwise on the next capture.
	 *
	 * Remains pending if no sink is ever assigned, and a pending waiter is retained by the bond
	 * until the next capture — nothing cancels it. This signals only sink availability, not the
	 * mounting of an overlay surface; observe the surface through its attachment or onmount.
	 */
	waitForSink(): Promise<HTMLElement | undefined> {
		return new Promise((resolve) => {
			if (this.sinkReady) {
				resolve(this.sink);
				return;
			}
			this.#sinkWaiters.add(resolve);
		});
	}

	anchor(name: string, value: () => number): () => void {
		return untrack(() => {
			if (DEV && this.#anchors.has(name)) {
				console.warn(
					`[ixirjs] Portal "${this.props.id}" already has a layer anchor named "${name}".`
				);
			}
			this.#anchors.set(name, value);
			return () => {
				if (this.#anchors.get(name) === value) this.#anchors.delete(name);
			};
		});
	}

	readAnchor(name: string): number | undefined {
		return this.#anchors.get(name)?.();
	}

	elevation(entry: PortalElevationEntry): number {
		const natural =
			this.#anchorRelative(entry.relation) ?? this.#band(entry.band) + (entry.rank ?? 0);
		return natural + resolveZIndexOffset(entry['z-index'], natural);
	}

	#anchorRelative(relation: LayerRelation | undefined): number | undefined {
		if (!relation) return undefined;
		if (relation.below !== undefined) {
			const anchor = this.readAnchor(relation.below);
			if (anchor !== undefined) return anchor - 1;
		}
		if (relation.above !== undefined) {
			const anchor = this.readAnchor(relation.above);
			if (anchor !== undefined) return anchor + 1;
		}
		return undefined;
	}

	#band(input: LayerInput): number {
		if (this.#portals) return this.#portals.band(input);
		if (typeof input === 'number') return input;
		const base = LAYER_BASE[input as keyof typeof LAYER_BASE];
		if (base === undefined) {
			throw new Error(`[PortalBond] Unknown layer band "${input}".`);
		}
		return base;
	}
}
