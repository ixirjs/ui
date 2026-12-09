/**
 * Tabs' shared object — a plain state class on the redesigned `Kernel`.
 *
 * Same surface the family always had (`{ tabs }`, `getBond`, `factory`, `select`/`unselect`,
 * `items`, `roving`, `tabContents`), none of the runtime. Tabs register at their root's init in
 * document order; the roving highlight over the enabled ones IS the selection (APG automatic
 * activation), so it is controlled by `props.value`; tab bodies register their content for
 * `Tabs.Content`.
 */
import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import type { Snippet } from 'svelte';
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { PresetLike } from '$ixirjs/ui/preset';
import { createRovingFocus, type RovingFocus } from '$ixirjs/ui/capability';
import type { TabBond } from './tab/bond.svelte';
import { byId } from '$ixirjs/ui/utils/dom.svelte';

export type TabsBondProps = {
	id?: string | undefined;
	value?: string | undefined;
	presets?:
		| { root?: PresetLike; header?: PresetLike; body?: PresetLike; content?: PresetLike }
		| undefined;
};

export type TabContent = {
	value: string;
	render: Snippet<[Record<string, unknown>]>;
	props: Record<string, unknown>;
};

// Narrow parent contract a TabBond child depends on, not the whole TabsBond.
export interface ITabs<T = unknown> {
	readonly id: string;
	readonly activeValue: string | undefined;
	readonly headerElement: HTMLElement | undefined;
	/** The tab that takes the tablist's single tab stop. Optional: older implementers omit it. */
	readonly tabStop?: string | undefined;
	mountItem(value: string, tab: TabBond<T>): () => void;
	unmountItem(id: string): void;
	/** A tab's `disabled` changed: re-derive the fallback tab stop. Optional: older implementers omit it. */
	refreshTabStop?(): void;
	select(value: string): void;
	unselect(): void;
}

export const TabsContext = Kernel.context<TabsBond>('bond/tabs');

export class TabsBond<T = unknown> implements ITabs<T> {
	readonly name = 'tabs';
	readonly props: TabsBondProps;
	/**
	 * Mounted tabs in document order. Reactive per key (`tabStop`'s `has`, `selectedItem`); no
	 * part iterates it — only the keyboard's `#enabledValues`, on demand.
	 */
	readonly items = new SvelteMap<string, TabBond<T>>();
	readonly #contents = new SvelteMap<string, TabContent>();
	readonly #roving: RovingFocus<TabBond<T>>;
	// Membership, as the tab stop needs it, through two equality-gated cells rather than a
	// reactive map every header reads: each flips O(1) times while the tabs register, so the
	// headers re-read them O(n) times in total (see `bench:growth`).
	/** The selected tab, once it has registered. */
	#mountedValue = $state<string | undefined>();
	/** The first enabled tab in document order. Re-derived by `refreshTabStop` when a tab's `disabled` toggles. */
	#firstEnabled = $state<string | undefined>();
	/**
	 * Whether every tab has registered (set by the root once mounted). Until then a value no tab
	 * has claimed yet may still be a later sibling's, so it keeps the stop — otherwise the server
	 * would render both the first tab and the selected one with `tabindex="0"`.
	 */
	#settled = $state(false);

	constructor(props: TabsBondProps) {
		this.props = props;
		// Controlled by `props.value`: an internal cell would drift the moment a tab is clicked and
		// the next arrow key would resume from the wrong tab.
		this.#roving = createRovingFocus<TabBond<T>>({
			ids: () => this.#enabledValues(),
			item: (id) => this.items.get(id),
			active: {
				get: () => this.props.value ?? null,
				set: (id) => (id === null ? this.unselect() : this.select(id))
			}
		});
	}

	static create(props: TabsBondProps): TabsBond {
		return new TabsBond(props);
	}
	/** @deprecated Use `TabsContext.get()`. */
	static get = (): TabsBond | undefined => TabsContext.get();

	get id(): string {
		return this.props.id ?? 'tabs';
	}
	get rootId(): string {
		return Kernel.id(this.id, 'tabs-root');
	}
	get headerId(): string {
		return Kernel.id(this.id, 'tabs-header');
	}
	get bodyId(): string {
		return Kernel.id(this.id, 'tabs-body');
	}

	#enabledValues(): string[] {
		const ids: string[] = [];
		for (const [id, tab] of this.items) if (!tab.props.disabled) ids.push(id);
		return ids;
	}

	// Stops at the first hit: tabs unmount in document order, so each one leaving is usually the
	// current first, and collecting every enabled value to take `[0]` made teardown O(n²). `keys()`
	// rather than iterating the map: SvelteMap's entry iterator reads every key's signal first.
	#firstEnabledValue(): string | undefined {
		for (const id of this.items.keys()) if (!this.items.get(id)!.props.disabled) return id;
		return undefined;
	}

	// The roving highlight, exposed for the tab header's roving tabindex.
	get roving(): RovingFocus<TabBond<T>> {
		return this.#roving;
	}

	/** Arrow/Home/End on the tablist. Moving the highlight selects; DOM focus then follows. */
	onkeydown(event: KeyboardEvent): void {
		if (event.defaultPrevented) return;
		const key = event.key;
		let moved: string | null;
		if (key === 'Home') moved = this.#roving.first();
		else if (key === 'End') moved = this.#roving.last();
		else if (key === 'ArrowLeft' || key === 'ArrowRight') {
			// Right-to-left tablists run the other way: ArrowLeft moves to the next tab (APG). Read
			// only for an arrow, so other keys never force a style flush.
			const rtl =
				event.currentTarget instanceof Element &&
				getComputedStyle(event.currentTarget).direction === 'rtl';
			moved = (key === 'ArrowRight') !== rtl ? this.#roving.next() : this.#roving.previous();
		} else return;
		event.preventDefault();
		this.focusTab(moved);
	}

	focusTab(id: string | null) {
		const header = id === null ? undefined : this.items.get(id)?.headerId;
		if (header) byId(header)?.focus();
	}

	get activeValue() {
		return this.props.value;
	}

	/**
	 * The tab that holds the tablist's one tab stop: the selected tab, or — with nothing (or an
	 * unknown value) selected — the first enabled one, so Tab can still enter the tablist.
	 */
	get tabStop(): string | undefined {
		const value = this.props.value;
		if (value === undefined) return this.#firstEnabled;
		if (!this.#settled || value === this.#mountedValue || this.items.has(value)) return value;
		return this.#firstEnabled;
	}

	/** Called by the root once its tabs have mounted: an unknown value now falls back to the first tab. */
	settle(): void {
		this.#settled = true;
	}

	get headerElement(): HTMLElement | undefined {
		return byId(this.headerId);
	}

	get selectedItem(): TabBond<T> | undefined {
		return this.props.value ? this.items.get(this.props.value) : undefined;
	}

	get tabContents(): Iterable<TabContent> {
		return this.#contents.values();
	}

	get activeTabContent() {
		return this.props.value ? this.#contents.get(this.props.value) : undefined;
	}

	mountItem<I extends T>(id: string, item: TabBond<I>) {
		// Nothing selected: the first enabled tab to register takes the selection.
		if (!this.props.value && !item.props.disabled) {
			this.props.value = item.props.value;
		}
		this.items.set(id, item as unknown as TabBond<T>);
		// Untracked: a tab registers from its root's init, and these reads must not subscribe the
		// block that is rendering it.
		untrack(() => {
			if (id === this.props.value) this.#mountedValue = id;
			if (this.#firstEnabled === undefined && !item.props.disabled) this.#firstEnabled = id;
		});
		return () => this.unmountItem(id);
	}

	unmountItem(id: string) {
		this.items.delete(id);
		untrack(() => {
			if (this.#mountedValue === id) this.#mountedValue = undefined;
			if (this.#firstEnabled === id) this.#firstEnabled = this.#firstEnabledValue();
		});
	}

	/** Called by a tab whose `disabled` changed; one equality-gated write, no header reads a tab. */
	refreshTabStop(): void {
		untrack(() => (this.#firstEnabled = this.#firstEnabledValue()));
	}

	select(id: string) {
		this.props.value = id;
	}

	unselect() {
		this.props.value = undefined;
	}

	registerTabContent(
		id: string,
		content: { render: Snippet<[Record<string, unknown>]>; props: Record<string, unknown> }
	) {
		this.#contents.set(id, { value: id, ...content });
	}

	unregisterTabContent(id: string) {
		this.#contents.delete(id);
	}

	getTab(id: string): TabBond<T> | undefined {
		return this.items.get(id);
	}
}
