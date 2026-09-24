/**
 * The small `Kernel` operations every family needs besides the element seam: `context`, `id`,
 * `claimId`, `compose`. Split out of `kernel.svelte.ts`; families still reach them only through
 * `Kernel` (`$ixirjs/ui/kernel/kernel.svelte`).
 */
import { getContext, setContext } from 'svelte';
import { composeHandlers } from '$ixirjs/ui/kernel/merge';

/** The merge layer for a consumer's props: user-supplied, composed first. */
export const USER_LAYER = Object.freeze({ nextIsUser: true });

/** Private brand on the object `Kernel.context()` returns — how `resolveState` tells a context
 * HANDLE apart from a Bond passed directly, without duck-typing on `.get`. */
const KERNEL_CONTEXT = Symbol('kernel-context-handle');
export function isKernelContextHandle(value: unknown): value is KernelContext<unknown> {
	return typeof value === 'object' && value !== null && (value as never)[KERNEL_CONTEXT] === true;
}

// ─── Context ───────────────────────────────────────────────────────────────────────────────────

export type KernelContext<T> = {
	/** The canonical context key (`@ixirjs/context/<name>`), for tests that seed a context map. */
	readonly key: string;
	share(value: T): T;
	get(): T | undefined;
	/** `get`, but `undefined` outside component init too — for objects built programmatically. */
	getOptional(): T | undefined;
	getOrThrow(message?: string): T;
};

/** A family's context: canonical key, one `share` at the root, `get` in every part. */
export function context<T>(name: string): KernelContext<T> {
	const key = `@ixirjs/context/${name}`;
	return {
		key,
		[KERNEL_CONTEXT]: true,
		share(value) {
			setContext(key, value);
			return value;
		},
		get() {
			return getContext<T | undefined>(key);
		},
		getOptional() {
			try {
				return getContext<T | undefined>(key);
			} catch {
				return undefined;
			}
		},
		getOrThrow(message) {
			const value = getContext<T | undefined>(key);
			if (value === undefined) throw new Error(message ?? `[ixirjs] "${name}" context is missing.`);
			return value;
		}
	} as KernelContext<T>;
}

// ─── Small things every family needs ────────────────────────────────────────────────────────────

/** An SSR-deterministic element id: `${part}-${seed}`, the seed being the root's `$props.id()`. */
export function id(seed: string, part: string): string {
	return `${part}-${seed}`;
}

/**
 * The same id, made unique when a part renders more than once under one family.
 *
 * Ids derive from the family's seed, so two `<Dialog.Header>`s under one root would otherwise
 * render `dialog-header-s1` twice — invalid HTML, and whichever one `aria-labelledby` names wins by
 * document order rather than by intent. The first instance keeps the canonical id (every cross-part
 * reference already points at it); later ones take the lowest free suffix. The slot is RELEASED on
 * teardown, so a part inside an `{#if}` reclaims its own id instead of drifting on every toggle.
 *
 * Deterministic across SSR and hydration: both passes initialise parts in document order, and the
 * server has no teardown to release anything.
 */
const idSlots = new WeakMap<object, Map<string, Set<number>>>();
export function claimId(
	owner: object,
	seed: string,
	part: string
): { id: string; release: () => void } {
	let byPart = idSlots.get(owner);
	if (!byPart) idSlots.set(owner, (byPart = new Map()));
	let used = byPart.get(part);
	if (!used) byPart.set(part, (used = new Set()));
	let n = 1;
	while (used.has(n)) n += 1;
	used.add(n);
	const base = id(seed, part);
	return { id: n === 1 ? base : `${base}-${n}`, release: () => used!.delete(n) };
}

/** A consumer handler composed before the part's own; the part's is skipped on `defaultPrevented`. */
export function compose<H extends (...args: never[]) => unknown>(
	consumer: H | undefined,
	own: H
): H {
	return consumer
		? (composeHandlers(own as never, consumer as never, USER_LAYER) as unknown as H)
		: own;
}
