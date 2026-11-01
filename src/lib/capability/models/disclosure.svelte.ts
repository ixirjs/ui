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
