import type { StateChangeCallback } from '$ixirjs/ui/types';
// Disclosure owns boolean operations, not storage. No selection model or array adaptation.
export interface Disclosure {
	readonly isOpen: boolean;
	open(): void;
	close(): void;
	toggle(): void;
}

export interface DisclosureBacking {
	get(): boolean;
	set(open: boolean): void;
}

export function createDisclosure(backing: DisclosureBacking): Disclosure {
	const close = () => {
		// Preserve the adapter's read-before-close ordering, including a throwing backing getter.
		void backing.get();
		backing.set(false);
	};
	return {
		get isOpen() {
			return Boolean(backing.get());
		},
		// Do not equality-gate: backing owners decide whether repeated requests should notify.
		open: () => backing.set(true),
		close,
		toggle: () => {
			if (backing.get()) close();
			else backing.set(true);
		}
	};
}

/**
 * The event and reason of the open/close that is about to happen. A gesture knows them; the write
 * happens one call later, inside a setter that takes no argument. Stage them here, take them back
 * in the commit. Cleared on the next microtask, so a stage no write follows cannot leak into a
 * later programmatic change.
 */
export class StagedChange<T extends object> {
	#staged: T | undefined;
	stage(context: T): void {
		this.#staged = context;
		queueMicrotask(() => {
			if (this.#staged === context) this.#staged = undefined;
		});
	}
	take(): T | Record<string, never> {
		const context = this.#staged ?? {};
		this.#staged = undefined;
		return context;
	}
	clear(): void {
		this.#staged = undefined;
	}
}

export interface ControlledBacking<T> {
	get(): T;
	/** The write when no root bound a commit — a Bond made with `create`. */
	write(next: T): void;
	/** Spread into every reported context as `bond`. */
	bond: unknown;
	/** Defaults to `Object.is`; `sameItems` for an array value. */
	equals?(a: T, b: T): boolean;
}

/** Element-wise `===` equality — the `equals` of an array-valued controlled prop. */
export function sameItems<T>(left: readonly T[], right: readonly T[]): boolean {
	return left.length === right.length && left.every((item, index) => item === right[index]);
}

/** A controlled value's write path, the one every Bond with a `$bindable` used to write by hand. */
export interface Controlled<T, C extends object> {
	/** The root wires how a new value is written and reported. */
	bind(commit: StateChangeCallback<T>): void;
	/** Equality-gated: an unchanged value reports nothing. `context` overrides a staged one. */
	set(next: T, context?: C): void;
	stage(context: C): void;
	take(): C | Record<string, never>;
	clear(): void;
	/** Runs `run` with `context` staged, cleared after: a move that changes nothing never reaches `set()`. */
	with(context: C | undefined, run: () => void): void;
}

export function createControlled<T, C extends object = { event?: Event; reason?: string }>(
	backing: ControlledBacking<T>
): Controlled<T, C> {
	const staged = new StagedChange<C>();
	const equals = backing.equals ?? Object.is;
	let commit: StateChangeCallback<T> | undefined;
	return {
		bind: (next) => {
			commit = next;
		},
		set: (next, context) => {
			if (equals(next, backing.get())) return;
			const taken = staged.take();
			if (commit) commit(next, { ...(context ?? taken), bond: backing.bond } as never);
			else backing.write(next);
		},
		stage: (context) => staged.stage(context),
		take: () => staged.take(),
		clear: () => staged.clear(),
		with: (context, run) => {
			staged.stage(context ?? ({} as C));
			try {
				run();
			} finally {
				staged.clear();
			}
		}
	};
}
