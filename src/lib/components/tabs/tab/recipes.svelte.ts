/**
 * A tab's parts as plain functions — the ONE definition of what each part does at init. Each
 * `tab-*.svelte` calls its recipe and renders the result; the `ixir()` Vite plugin's fusion calls
 * the same recipes from one generated component per static `<Tab.Root>` subtree (`fuse.json`).
 * Every recipe runs during a component's init: context, `onDestroy` and `$derived` need an owner.
 *
 * `Tab.Body` has no recipe: it renders nothing in place, registering a snippet `Tabs.Content`
 * renders elsewhere, so a fused unit hands it to a call-site snippet.
 */
import { onDestroy } from 'svelte';
import { createAttachmentKey } from 'svelte/attachments';
import type { Base } from '$ixirjs/ui/authoring';
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { Factory } from '$ixirjs/ui/types';
import { port } from '$ixirjs/ui/utils/port';
import { TabsContext } from '$ixirjs/ui/components/tabs/bond.svelte';
import type { TabPresets } from '$ixirjs/ui/components/tabs/types';
import { TabBond, TabContext } from './bond.svelte';
import { childrenLeaf } from './children-leaf.svelte';

type Props = () => Record<string, unknown>;

/** The tab a part belongs to — the Root's shared Bond, or a thrown usage error. */
export const tabBond = (part: string) =>
	TabContext.getOrThrow(`<Tab.${part} /> must be used within a <Tab.Root />`);

/** The root's own props, each read live through a thunk. */
export type TabRootInput = {
	readonly value: () => string;
	readonly disabled: () => boolean | undefined;
	readonly data: () => unknown;
	readonly presets: () => TabPresets | undefined;
	/** Read once, at init, by design. */
	readonly factory?: Factory<TabBond> | undefined;
};

/**
 * Builds, shares and registers the tab's Bond (document order). The root owns no element: its leaf
 * renders the children alone, so `{@render leaf(el, children, args)}` is what it rendered before.
 */
export function tabRoot(id: string, input: TabRootInput) {
	// Assert we're inside a <Tabs> (throws otherwise); the bond itself isn't needed here.
	TabsContext.getOrThrow('TabRoot must be used within a Tabs component.');
	const bondProps = {
		get id() {
			return id;
		},
		get value() {
			return input.value();
		},
		get disabled() {
			return input.disabled() ?? false;
		},
		get data() {
			return input.data();
		},
		get presets() {
			return input.presets();
		}
	};
	const build = input.factory;
	const bond = TabContext.share(build ? build(bondProps) : TabBond.create(bondProps));
	// Registered at init — document order — and released on teardown.
	// `onDestroy` over `$effect.pre(() => unmount)`: a teardown-only callback needs no effect.
	// On the server it runs once the whole render is done, so no sibling sees the release.
	const unmount = bond.mount();
	if (unmount) onDestroy(unmount);
	return { bond, el: undefined, leaf: childrenLeaf, args: { tab: bond } };
}

/** Dispatches: `as`/`base` are read from the props, which the Kernel keeps off the element. */
export function tabHeader(rest: Props, bond = tabBond('Header')) {
	// Every header lives in the tablist: portaled into `Tabs.Header`, hidden when there is none.
	// Key AND function are minted once, so a state change never re-parents (and blurs) the header.
	const portalKey = createAttachmentKey();
	const intoHeader = (node: HTMLElement) => {
		const headerElement = bond.tabs?.headerElement;
		if (!headerElement) {
			node.hidden = true;
			return;
		}
		return port(node, headerElement);
	};

	function onclick() {
		if (bond.props.disabled) return;
		bond.select();
	}

	// Gated: both read the tabs' selected value, so a switch re-resolves the two headers whose
	// boolean flipped, not the whole tablist.
	const active = $derived(bond.isActive);
	const tabStop = $derived(bond.isTabStop);

	const el = Kernel.element(rest, {
		preset: 'tab.header',
		class:
			'text-foreground/50 bg-foreground/0 hover:bg-foreground/5 active:bg-foreground/10 flex cursor-pointer items-center px-2 py-2 text-sm font-medium transition-colors duration-100',
		state: bond,
		as: () => (rest().as as string | undefined) ?? 'button',
		base: () => rest().base as Base | undefined,
		// The selected/disabled classes ride the instance layer, under the consumer's own layer.
		// An inactive, enabled, unthemed tab yields no layer, so it stays on the static lane (L1); the
		// layer is read inside the memo, so a switch re-routes exactly the two tabs whose state flipped.
		layer: () => {
			const own = bond.props.presets?.header;
			const disabled = bond.props.disabled;
			if (own === undefined && !active && !disabled) return undefined;
			const state = `${active ? 'text-primary bg-primary/5 hover:bg-primary/10 active:bg-primary/15' : ''} ${disabled ? 'opacity-50' : ''}`;
			return own === undefined
				? { class: state }
				: ({ bond: context }) => {
						const layer = typeof own === 'function' ? own({ bond: context }) : own;
						return { ...layer, class: [state, (layer as { class?: unknown })?.class] };
					};
		},
		attrs: () => {
			const disabled = bond.props.disabled ?? false;
			const attrs: Record<string, unknown> = {
				id: bond.headerId,
				'aria-disabled': disabled,
				'data-controler-id': bond.tabs?.id,
				'data-active': active,
				// Roving tabindex (APG tabs): Tab enters the tablist once, arrows move between tabs.
				// With nothing selected, the first enabled tab keeps the stop.
				tabindex: tabStop ? 0 : -1,
				'aria-selected': active,
				'data-selected': active ? '' : undefined,
				role: 'tab',
				type: 'button',
				onclick,
				[portalKey]: intoHeader
			};
			if (disabled) attrs.disabled = true;
			if (bond.panelId) attrs['aria-controls'] = bond.panelId;
			return attrs;
		}
	});
	return { el, leaf: Kernel.render(el), args: { tab: bond } };
}

/** Inert: it contributes no id, and nothing resolves one. */
export function tabDescription(rest: Props, bond = tabBond('Description')) {
	const el = Kernel.element(rest, {
		preset: 'tab.description',
		class: 'border-border',
		state: bond,
		layer: () => bond.props.presets?.description,
		as: () => (rest().as as string | undefined) ?? 'p',
		base: () => rest().base as Base | undefined
	});
	return { el, leaf: Kernel.render(el), args: { tab: bond } };
}
