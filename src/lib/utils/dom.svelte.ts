/**
 * @deprecated No caller in the library; reachable only through the `authoring` re-export, which the
 * API baseline keeps. Derive element ids from the family seed with `Kernel.id(seed, part)` instead.
 */
export function getElementId(id: string, kind: string) {
	return `${kind}-${id}`;
}

export function isBrowser(): boolean {
	return typeof window !== 'undefined' && typeof document !== 'undefined';
}

/** True when `el` is a real DOM Element and `target` is `el` itself or a descendant.
 *  `el` is typed `unknown` so it accepts Element | VirtualElement | null | undefined
 *  without a cast at the call site; the `instanceof` narrow keeps `.contains` safe.
 *  (Note: `Node.contains(node)` is true for the node itself, so no separate `=== target` check is needed.) */
export function containsTarget(el: unknown, target: EventTarget | null): boolean {
	return el instanceof Element && el.contains(target as Node | null);
}

/** Synchronous, non-reactive read of the prefers-reduced-motion media query.
 *  For a reactive version use the `reducedMotion()` rune. SSR-safe (returns false). */
// One MediaQueryList, created on first browser read: its `.matches` is live, so re-querying per call
// only allocated a new list each time.
let reducedMotion: MediaQueryList | undefined;

export function prefersReducedMotion(): boolean {
	if (!isBrowser()) return false;
	reducedMotion ??= window.matchMedia('(prefers-reduced-motion: reduce)');
	return reducedMotion.matches;
}

/** Single source of truth for what counts as a tabbable element. */
const FOCUSABLE_SELECTORS = [
	'a[href]',
	'button:not([disabled])',
	'textarea:not([disabled])',
	'input:not([disabled])',
	'select:not([disabled])',
	'[tabindex]:not([tabindex="-1"])'
];

// The selectors over-match: an `<input hidden>`, an input with `tabindex="-1"`, anything inside an
// `[inert]`/`[hidden]` subtree or under `display: none` all match yet never take Tab focus.
function isTabbable(el: HTMLElement): boolean {
	return (
		el.tabIndex >= 0 &&
		!el.closest('[inert], [hidden]') &&
		(el.checkVisibility?.({ visibilityProperty: true }) ?? true)
	);
}

function tabbables(root: Element, selectors: string[]): HTMLElement[] {
	return [...root.querySelectorAll<HTMLElement>(selectors.join(', '))].filter(isTabbable);
}

export function focusTrap(ev: KeyboardEvent) {
	// cycle Tab/Shift+Tab within the container
	if (ev.key !== 'Tab') return;
	const node = ev.currentTarget as HTMLElement;
	const selector = FOCUSABLE_SELECTORS.join(', ');
	const active = document.activeElement;
	// Only the first or last tabbable wraps; focus on anything else is left to the browser, and the
	// visibility probes below run on one or two candidates instead of every focusable.
	if (!(active instanceof HTMLElement) || !node.contains(active) || !active.matches(selector))
		return;

	const candidates = node.querySelectorAll<HTMLElement>(selector);
	const scan = (from: number, step: 1 | -1) => {
		for (let i = from; i >= 0 && i < candidates.length; i += step)
			if (isTabbable(candidates[i]!)) return candidates[i];
	};
	const first = () => scan(0, 1);
	const last = () => scan(candidates.length - 1, -1);

	if (ev.shiftKey ? active === first() : active === last()) {
		ev.preventDefault();
		(ev.shiftKey ? last() : first())?.focus();
	}
}

export function focus(element: Element | null, elementsSelectors: string[] = FOCUSABLE_SELECTORS) {
	const firstFocusable = element ? tabbables(element, elementsSelectors)[0] : undefined;

	((firstFocusable || element) as HTMLElement)?.focus({ preventScroll: true });
}
