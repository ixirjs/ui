/**
 * Tree's parts as plain functions — the ONE definition of what each part does at init.
 *
 * Each `tree-*.svelte` calls its recipe and renders the result; the `ixir()` Vite plugin's fusion
 * calls the same recipes from one generated component per static `<Tree.Root>` subtree
 * (`fuse.json`). The unit is one NODE: a nested `<Tree.Root>` is its own unit, rendered from the
 * call site inside this one's body. Every recipe runs during a component's init: `Kernel.element`,
 * context and `$effect` need an owner.
 */
import { BROWSER } from 'esm-env';
import { untrack } from 'svelte';
import { createAttachmentKey } from 'svelte/attachments';
import { animate, type Base } from '$ixirjs/ui/authoring';
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import { stopMotion } from '$ixirjs/ui/components/element';
import type { StateChangeCallback } from '$ixirjs/ui/types';
import type { Factory } from '$ixirjs/ui/types';
import { TreeBond, TreeContext } from './bond.svelte';
import { treeBodyMotion } from './body-motion.svelte';
import type { TreeRootProps } from './types';

type Props = () => Record<string, unknown>;

/** The node a part belongs to — the Root's shared Bond, or a thrown usage error. */
export const treeBond = (part: string) =>
	TreeContext.getOrThrow(`<Tree.${part} /> must be used within a <Tree.Root />`);

/** The root's own props, each read live through a thunk (an accessor literal is V8's slow path). */
export type TreeRootInput = {
	readonly open: () => boolean | undefined;
	readonly disabled: () => boolean | undefined;
	readonly presets: () => TreeRootProps['presets'];
	readonly onopenchange: () => StateChangeCallback<boolean, TreeBond> | undefined;
	/** Read once, at init, by design. */
	readonly factory?: Factory<TreeBond> | undefined;
	/** The shipped root's `$bindable` write; a fused root has none (`bind:open` is not fused). */
	readonly setOpen?: ((next: boolean) => void) | undefined;
};

/** Builds, shares and registers the node's Bond (document order), then the root element. */
export function treeRoot(id: string, input: TreeRootInput, rest: Props) {
	// A prop the node may write: a writable derived follows the caller's value until the node writes
	// its own, and the caller's next change wins again — what an unbound prop does.
	let open = $derived(input.open() ?? false);
	const write = (next: boolean) => {
		open = next;
		input.setOpen?.(next);
	};
	const bondProps = {
		get id() {
			return id;
		},
		get open() {
			return open;
		},
		set open(next: boolean) {
			write(next);
		},
		get disabled() {
			return input.disabled() ?? false;
		},
		get presets() {
			return input.presets();
		}
	};
	// The Bond reads its parent from context BEFORE this node shares its own.
	const build = input.factory;
	const bond = TreeContext.share(build ? build(bondProps) : TreeBond.create(bondProps));
	// Controlled state: the Bond decides, the root writes, the callback fires after the write.
	bond.bindCommit((next, context) => {
		write(next);
		input.onopenchange()?.(next, context);
	});
	// Registered with the parent node at init — document order — and released on teardown.
	const detach = bond.attachToParent();
	$effect(() => detach);
	// Fixed at construction: a node never changes parent.
	const nested = bond.parent !== undefined;

	const el = Kernel.element(rest, {
		preset: 'tree',
		class: 'flex flex-col',
		state: bond,
		layer: () => bond.props.presets?.root,
		variantProps: () => ({ open, disabled: input.disabled() ?? false }),
		// The outermost node is the `tree`, labelled by its header; a nested node's wrapper is
		// presentational, so its header (treeitem) and body (group, owned by the header) sit directly
		// in the parent's group. `aria-expanded` lives on the header.
		attrs: () =>
			nested
				? { id: bond.rootId, role: 'none' }
				: {
						id: bond.rootId,
						role: 'tree',
						'aria-labelledby': bond.headerId,
						'aria-disabled': input.disabled() ?? false
					}
	});
	return { bond, el };
}

/** The header IS its treeitem `<div>`: a literal part, so it returns the element alone. */
export function treeHeader(rest: Props, bond = treeBond('Header')) {
	const owner = bond.keyboardOwner;

	// The treeitem's id, written here so the root (`aria-labelledby`) and the body
	// (`aria-labelledby`) can name it — and so the keyboard model can list this node.
	const id = Kernel.id(bond.id, 'tree-header');
	bond.headerId = id;

	// A consumer's handler composes before these and cancels them by preventing default.
	function onpointerdown(event: PointerEvent) {
		if (event.defaultPrevented || event.button > 0 || event.isPrimary === false) return;
		if (bond.isDisabled) return;
		bond.stageOpenChange({ event, reason: 'trigger' });
		bond.toggle();
	}
	function onkeydown(event: KeyboardEvent) {
		if (event.defaultPrevented) return;
		// Expand/collapse follow the reading direction: in RTL, Left is "into" and Right is "out of".
		const horizontal = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
		const rtl = horizontal && getComputedStyle(event.currentTarget as Element).direction === 'rtl';
		const key = rtl ? (event.key === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft') : event.key;
		if (key === 'Enter' || key === ' ') {
			if (event.repeat) return;
			event.preventDefault();
			if (bond.isDisabled) return;
			bond.stageOpenChange({ event, reason: 'trigger' });
			bond.toggle();
			return;
		}
		// Horizontal arrows on a tree are expand/collapse, not "move the highlight"; vertical arrows
		// and Home/End walk the owner's visible treeitems.
		if (key === 'ArrowRight') {
			// A body makes the node expandable (the `aria-expanded` rule below); a closed body's child
			// nodes are deferred until it first opens, so `hasChildren` cannot answer yet.
			if (!bond.isOpen && (bond.hasChildren || bond.bodyId)) bond.open();
			else if (bond.isOpen) owner.focusNode(bond.firstChildHeaderId);
			else return;
		} else if (key === 'ArrowLeft') {
			if (bond.isOpen) bond.close();
			else owner.focusNode(bond.parentHeaderId);
		} else if (!owner.move(key)) return;
		event.preventDefault();
	}
	function onfocus() {
		owner.notifyFocused(id);
	}

	// Gated: the owner's focused id moves on every arrow, so only the two headers whose boolean
	// flipped re-resolve, not every visible treeitem.
	const isTabStop = $derived(owner.focusedId === id);

	return Kernel.element(rest, {
		preset: 'tree.header',
		class: 'cursor-pointer',
		state: bond,
		layer: () => bond.props.presets?.header,
		attrs: () => {
			const disabled = bond.isDisabled;
			// Roving tabindex over the visible treeitems — exactly one node is in the tab order.
			const attrs: Record<string, unknown> = {
				id,
				tabindex: disabled || !isTabStop ? -1 : 0,
				role: 'treeitem',
				// Fixed per node. Set size and position are left to the accessibility tree: with the
				// body owned here and nested wrappers `role="none"`, each group's children are exactly
				// its treeitems, which browsers count themselves. Writing them would make every sibling
				// re-render on each registration — the `bench:growth` defect class.
				'aria-level': bond.level,
				// The group is a DOM sibling; owning it nests it under this treeitem, as APG's does.
				'aria-owns': bond.bodyId,
				'aria-controls': bond.bodyId,
				// Only an expandable node carries it: one with a `Tree.Body`, which writes `bodyId` at
				// its init — this node's own state, so no sibling re-renders. The body inits after this
				// header, so the server cannot know yet and keeps emitting it; the client drops it from
				// a leaf once hydrated.
				'aria-expanded': bond.bodyId || !BROWSER ? bond.isOpen : undefined,
				onpointerdown,
				onkeydown,
				onfocus
			};
			if (disabled) {
				attrs.disabled = true;
				attrs['aria-disabled'] = 'true';
			}
			return attrs;
		}
	});
}

/**
 * The body IS its group `<div>`: a literal part. Its element always renders (the header names it);
 * a node closed at mount renders its children once `live()` holds, from its first open on, unless
 * the shipped part passes `eager` (fusion refuses a body that sets it).
 */
export function treeBody(rest: Props, bond = treeBond('Body'), eager = false) {
	// The group's id, written here so the header can name it in `aria-controls`.
	const id = Kernel.id(bond.id, 'tree-body');
	bond.bodyId = id;

	// An attachment, not a `motion` phase: an animate-only driver rides the element's own spread and
	// keeps this part on a literal leaf. Handing it to `motion` escalates to `HtmlElement`, which is
	// a component boundary — +2 hydration anchors per part. The key is minted once, at init.
	//
	// Keyed only once the body has been closed: an open body at rest is its natural state, and the
	// attachment's effects were 28% of a fused node's mount. A spread builds them for any value under
	// the key, `undefined` included, so the key itself is left out. Armed once, it stays.
	const openAtMount = untrack(() => bond.isOpen);
	const motion = treeBodyMotion({}, openAtMount);
	const motionKey = createAttachmentKey();
	let armed = false;
	const el = Kernel.element(rest, {
		preset: 'tree.body',
		class: 'overflow-hidden pl-4',
		state: bond,
		layer: () => bond.props.presets?.body,
		attrs: () => {
			const attrs = { id, role: 'group', 'aria-labelledby': bond.headerId };
			armed ||= !bond.isOpen;
			return armed ? { [motionKey]: motion, ...attrs } : attrs;
		}
	});
	// A closed node's subtree is built on its first open, then kept: it was ~83% of a closed node's
	// mount, paid for nodes never expanded. Same rule as `Popover.Content`.
	// A node open at mount needs no gate, and gets none (`live` undefined): its children render
	// through a direct call. A gate there cost an open node 37% — Bond state read from a block
	// re-runs it as children register (perf-vs-shadcn-2026-08.md §15) — and 17% as a constant.
	// An `eager` body is built at mount, open or not, so it needs none either.
	if (openAtMount || eager) return { el, live: undefined };
	let opened = false;
	const live = $derived((opened ||= bond.isOpen));
	return { el, live: (): boolean => live };
}

/**
 * Dispatches: `as`/`base` stay available to a consumer, and a theme may retag it. Both are read
 * from the props, which the Kernel keeps off the element. `open` mirrors the node and is never an
 * attribute; the shipped part takes it out of its props, a fused one arrives with it.
 */
export function treeIndicator(rest: Props, bond = treeBond('Indicator')) {
	const props: Props = () => {
		const all = rest();
		if (!('open' in all)) return all;
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		const { open, ...others } = all;
		return others;
	};
	// A driver, not a transition: the arrow rotates in place on mount and every toggle. It rides the
	// element's own spread as an attachment rather than as a `motion` phase — `motion` escalates to
	// `HtmlElement`, a component boundary worth +2 hydration anchors. The key is minted once, at init.
	const motionKey = createAttachmentKey();
	// The cleanup cancels a superseded run; without it every toggle leaves another filled WAAPI
	// animation on the element (what the `motion` driver used to do for this part).
	const rotate = (node: HTMLElement) => {
		const controller = animate(
			node,
			{ rotate: 90 * +bond.isOpen },
			{ duration: 0.18, ease: 'circOut' }
		);
		return () => stopMotion(controller, node);
	};
	const el = Kernel.element(props, {
		preset: 'tree.indicator',
		class: 'border-border aspect-square h-fit',
		state: bond,
		layer: () => bond.props.presets?.indicator,
		as: () => rest().as as string | undefined,
		base: () => rest().base as Base | undefined,
		attrs: () => ({ [motionKey]: rotate })
	});
	return { el, leaf: Kernel.render(el), args: { tree: bond } };
}
