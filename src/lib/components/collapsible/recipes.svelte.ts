/**
 * Collapsible's parts as plain functions — the ONE definition of what each part does at init.
 * Each `collapsible-*.svelte` calls its recipe and renders the result; the `ixir()` Vite plugin's
 * fusion calls the same recipes from one generated component per static `<Collapsible.Root>`
 * subtree (`fuse.json`). A nested `<Collapsible.Root>` is its own unit, rendered from the call site
 * inside this one's body. Every recipe runs during a component's init: `Kernel.element`, context and
 * `$effect` need an owner.
 */
import { createAttachmentKey } from 'svelte/attachments';
import { rotateOnOpen, type Base } from '$ixirjs/ui/authoring';
import { pressKeydown } from '$ixirjs/ui/capability';
import { Kernel, type KernelElement } from '$ixirjs/ui/kernel/kernel.svelte';
import type { Factory, StateChangeCallback } from '$ixirjs/ui/types';
import { CollapsibleBond, CollapsibleContext } from './bond.svelte';
import { attachCollapsibleBodyMotion } from './motion.svelte';
import type { CollapsiblePresets } from './types';

type Props = () => Record<string, unknown>;

/**
 * The shipped part's own props, read straight from its destructure rather than through the rest
 * proxy on every resolve. A fused part has none: they arrive in `rest`, which the recipe reads
 * instead (and the Kernel keeps off the element).
 */
export type CollapsibleOwnProps = {
	readonly as: () => string | undefined;
	readonly base: () => Base | undefined;
	readonly animate?: (() => unknown) | undefined;
};

/** The collapsible a part belongs to — the Root's shared Bond, or a thrown usage error. */
export const collapsibleBond = (part: string) =>
	CollapsibleContext.getOrThrow(
		`<Collapsible.${part} /> must be used within a <Collapsible.Root />`
	);

/** The root's own props, each read live through a thunk (an accessor literal is V8's slow path). */
export type CollapsibleRootInput = {
	readonly open: () => boolean | undefined;
	readonly value: () => string | undefined;
	readonly data: () => unknown;
	readonly disabled: () => boolean | undefined;
	readonly presets: () => CollapsiblePresets | undefined;
	readonly onopenchange: () => StateChangeCallback<boolean, CollapsibleBond> | undefined;
	/** Read once, at init, by design. */
	readonly factory?: Factory<CollapsibleBond> | undefined;
	/** The shipped root's `$bindable` write; a fused root has none (`bind:open` is not fused). */
	readonly setOpen?: ((next: boolean) => void) | undefined;
};

/**
 * A fused root's own `open` cell: it has no `$bindable`, so a writable derived follows the
 * caller's value until the root writes its own, and the caller's next change wins again — what an
 * unbound prop does. The shipped root reads and writes its `$bindable` directly and never builds it.
 */
function ownOpen(read: () => boolean | undefined) {
	let open = $derived(read() ?? false);
	return {
		read: () => open,
		write: (next: boolean) => {
			open = next;
		}
	};
}

/** Builds and shares the Bond, wires the controlled `open`, then the root element. */
export function collapsibleRoot(id: string, input: CollapsibleRootInput, rest: Props) {
	const own = input.setOpen ? undefined : ownOpen(input.open);
	const read = (own?.read ?? input.open) as () => boolean;
	const write = own?.write ?? input.setOpen!;
	// Live props: read through getters wherever the Bond needs them.
	const bondProps = {
		get id() {
			return id;
		},
		get open() {
			return read();
		},
		set open(next: boolean) {
			write(next);
		},
		get disabled() {
			return input.disabled() ?? false;
		},
		get value() {
			return input.value();
		},
		get data() {
			return input.data();
		},
		get presets() {
			return input.presets();
		}
	};
	// The Bond reads its parent from context BEFORE this node shares its own. Shared even in a
	// sealed unit: the header and indicator dispatch, so a consumer `base` may read it.
	const build = input.factory;
	const bond = CollapsibleContext.share(
		build ? build(bondProps) : CollapsibleBond.create(bondProps)
	);
	// Controlled state: the Bond decides, the root writes, the callback fires after the write.
	bond.bindCommit((next, context) => {
		write(next);
		input.onopenchange()?.(next, context);
	});

	const el = Kernel.element(rest, {
		preset: 'collapsible',
		class: 'border-border flex w-full flex-col overflow-hidden',
		state: bond,
		layer: () => bond.props.presets?.root,
		variantProps: () => ({ open: read(), disabled: input.disabled() ?? false }),
		attrs: () => ({ id: bond.rootId })
	});
	return { bond, el };
}

/**
 * Dispatches: `as`/`base` stay available to a consumer, and a theme may retag the header. Both are
 * read from the props, which the Kernel keeps off the element.
 */
export function collapsibleHeader(
	rest: Props,
	bond = collapsibleBond('Header'),
	own?: CollapsibleOwnProps
) {
	const as = own?.as ?? (() => rest().as as string | undefined);
	// Pointer and Enter/Space toggle; a consumer preventing the default keeps the state as it is.
	function toggle(event: Event) {
		if (bond.isDisabled) return;
		bond.stageOpenChange({ event, reason: 'trigger' });
		bond.toggle();
	}
	function onclick(event: MouseEvent) {
		if (!event.defaultPrevented) toggle(event);
	}
	const onkeydown = pressKeydown(toggle);

	const el = Kernel.element(rest, {
		preset: 'collapsible.header',
		class: 'border-border flex cursor-pointer items-center gap-2',
		state: bond,
		layer: () => bond.props.presets?.header,
		as,
		base: own?.base ?? (() => rest().base as Base | undefined),
		attrs: () => {
			const disabled = bond.isDisabled;
			// `as`, not the rendered node: the same answer on the server and after hydration.
			const isButton = as() === 'button';
			const attrs: Record<string, unknown> = {
				id: bond.headerId,
				'aria-disabled': disabled ? 'true' : 'false',
				disabled: isButton ? disabled || undefined : undefined,
				role: isButton ? undefined : 'button',
				tabindex: isButton ? undefined : disabled ? -1 : 0,
				'aria-controls': bond.bodyId,
				'aria-expanded': bond.isOpen,
				'data-state': bond.isOpen ? 'open' : 'closed',
				onclick,
				onkeydown
			};
			return attrs;
		}
	});
	// Bound once, here: `{@render leaf(...)}` with a plain identifier compiles to a direct call on
	// both platforms — no snippet block, no hydration anchor.
	return { el, leaf: Kernel.render(el), args: { collapsible: bond } };
}

/**
 * Dispatches, like the header. `animate` is this part's own prop and never an attribute: the
 * recipe reads it from the props and keeps it off the element.
 */
export function collapsibleIndicator(
	rest: Props,
	bond = collapsibleBond('Indicator'),
	own?: CollapsibleOwnProps
) {
	const animateOf = own?.animate ?? (() => rest().animate);
	const props: Props = own
		? rest
		: () => {
				const all = rest();
				if (!('animate' in all)) return all;
				// eslint-disable-next-line @typescript-eslint/no-unused-vars
				const { animate, ...others } = all;
				return others;
			};
	// A driver, not a transition: the arrow rotates in place on mount and every toggle. It rides the
	// element's own spread as an attachment rather than as a `motion` phase — `motion` escalates to
	// `HtmlElement`, a component boundary worth +2 hydration anchors. The key is minted once, at init.
	const motionKey = createAttachmentKey();
	const defaultAnimate = rotateOnOpen(() => bond.isOpen, 180, {
		duration: 0.3,
		ease: 'anticipate'
	});

	const el: KernelElement = Kernel.element(props, {
		preset: 'collapsible.indicator',
		class: 'border-border flex size-4 items-center justify-center',
		state: bond,
		layer: () => bond.props.presets?.indicator,
		as: own?.as ?? (() => rest().as as string | undefined),
		base: own?.base ?? (() => rest().base as Base | undefined),
		// Yields to a resolved `animate` (which escalates to `HtmlElement`) and to `motion={null}`,
		// as the accordion indicator does, so a themed rotation never runs twice.
		attrs: () => {
			const attrs = { id: bond.indicatorId, role: 'icon' };
			const animate = animateOf();
			if (animate) return { [motionKey]: animate, ...attrs };
			return 'animate' in el.resolvedMotion() || props().motion === null
				? attrs
				: { [motionKey]: defaultAnimate, ...attrs };
		}
	});
	return { el, leaf: Kernel.render(el), args: { collapsible: bond } };
}

/**
 * The body IS its `<div>`: a literal part. The element always renders (the header names it); its
 * content is built on first open, then kept, through `live()`. Same rule as `Popover.Content`: a
 * closed collapsible paid for content never shown. The shipped part's `eager` builds it at mount
 * (fusion refuses a body that sets it).
 */
export function collapsibleBody(rest: Props, bond = collapsibleBond('Body'), eager = false) {
	// An attachment, not a `motion` phase: an animate-only driver rides the element's own spread and
	// keeps this part on a literal leaf. Handing it to `motion` escalates to `HtmlElement`, which is
	// a component boundary — +2 hydration anchors per part. The key is minted once, at init.
	const motion = attachCollapsibleBodyMotion();
	const motionKey = createAttachmentKey();
	const el = Kernel.element(rest, {
		preset: 'collapsible.body',
		class: 'border-border',
		state: bond,
		layer: () => bond.props.presets?.body,
		attrs: () => ({
			[motionKey]: motion,
			id: bond.bodyId,
			'aria-labelledby': bond.headerId,
			'data-state': bond.isOpen ? 'open' : 'closed',
			role: 'region',
			inert: bond.isOpen ? undefined : true
		})
	});
	let opened = eager;
	const live = $derived((opened ||= bond.isOpen));
	return { el, live: (): boolean => live };
}
