/**
 * AccordionItem's parts as plain functions — the ONE definition of what each part does at init.
 * Each `accordion-item-*.svelte` calls its recipe and renders the result; the `ixir()` Vite plugin's
 * fusion calls the same recipes from one generated component per static `<AccordionItem.Root>`
 * subtree (`fuse.json`). Every recipe runs during a component's init: `Kernel.element`, context and
 * `$effect` need an owner.
 *
 * A part that dispatches returns `{ el, leaf, args }` — the element, its render leaf (bound once
 * here, so `{@render leaf(…)}` stays a direct call) and the snippet argument — and the body adds
 * `open`, the gate its render tag reads.
 */
import { rotateOnOpen, type Base } from '$ixirjs/ui/authoring';
import { createAttachmentKey } from 'svelte/attachments';
import { Kernel, type KernelElement } from '$ixirjs/ui/kernel/kernel.svelte';
import type { Factory } from '$ixirjs/ui/types';
import { AccordionItemBond, AccordionItemContext } from './bond.svelte';
import { enterAccordionItemBody, exitAccordionItemBody } from './motion.svelte';
import type { AccordionItemPresets } from './types';

type Props = () => Record<string, unknown>;

/** The item a part belongs to — the Root's shared Bond, or a thrown usage error. */
export const itemBond = (part: string) =>
	AccordionItemContext.getOrThrow(
		`<AccordionItem.${part} /> must be used within an <AccordionItem.Root />`
	);

/** The root's own props, each read live through a thunk (an accessor literal is V8's slow path). */
export type AccordionItemRootInput = {
	readonly value: () => string | undefined;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	readonly data: () => any;
	readonly disabled: () => boolean | undefined;
	readonly presets: () => AccordionItemPresets | undefined;
	readonly as: () => string | undefined;
	readonly base: () => Base | undefined;
	/** Read once, at init, by design. */
	readonly factory?: Factory<AccordionItemBond> | undefined;
};

/** Builds, shares and registers the item's Bond (document order), then the root element. */
export function accordionItemRoot(id: string, input: AccordionItemRootInput, rest: Props) {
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
	const bond = AccordionItemContext.share(
		build ? build(bondProps) : AccordionItemBond.create(bondProps)
	);
	// Registered at init — document order — and released on teardown.
	const detach = bond.parent.attachItem(bond.id, bond);
	$effect(() => detach);

	// Dispatches rather than writing a literal `<div>`: an item is the part a theme retags — the docs
	// preset renders it as `<li>` through `render.as` — and `as`/`base` stay available to a consumer.
	// The price is the dispatch (+1 anchor, ~2–3 µs per item), paid only here.
	const el = Kernel.element(rest, {
		preset: 'accordion.item',
		class: 'border-border',
		state: bond,
		layer: () => bond.props.presets?.root,
		as: input.as,
		base: input.base,
		attrs: () => ({ id: bond.rootId })
	});
	return { bond, el, leaf: Kernel.render(el), args: { accordionItem: bond } };
}

/** The header IS its `<button>`: a literal part, so it returns the element alone. */
export function accordionItemHeader(rest: Props, bond = itemBond('Header')) {
	// APG accordion: the button's click toggles — a primary press, or Enter/Space through the
	// button's own activation — so a right-click or a touch that scrolls does not. Arrows and
	// Home/End move focus and nothing else.
	function onclick(event: MouseEvent) {
		if (event.defaultPrevented || bond.isDisabled) return;
		bond.toggle();
	}
	function onkeydown(event: KeyboardEvent) {
		if (event.defaultPrevented) return;
		if (bond.parent.move(bond, event.key)) event.preventDefault();
	}
	function onfocus() {
		bond.parent.notifyFocused(bond.id);
	}

	// Gated per header: `isOpen` reads the root's value list and `isTabStop` its roving stop, so a
	// toggle or an arrow re-resolves the headers whose boolean flipped, not every sibling.
	const open = $derived(bond.isOpen);
	const tabStop = $derived(bond.parent.isTabStop(bond));

	return Kernel.element(rest, {
		preset: 'accordion.item.header',
		class: 'border-border relative box-border flex w-full cursor-pointer items-center',
		state: bond,
		layer: () => bond.props.presets?.header,
		attrs: () => {
			const disabled = bond.isDisabled;
			const attrs: Record<string, unknown> = {
				id: bond.headerId,
				type: 'button',
				'aria-expanded': open,
				'data-state': open ? 'open' : 'closed',
				tabindex: tabStop ? 0 : -1,
				onclick,
				onkeydown,
				onfocus
			};
			if (open) attrs['aria-controls'] = bond.bodyId;
			if (disabled) {
				attrs['aria-disabled'] = true;
				attrs.disabled = true;
			}
			return attrs;
		}
	});
}

export function accordionItemIndicator(rest: Props, bond = itemBond('Indicator')) {
	// An attachment in `attrs`, not `motion`, which would escalate to `HtmlElement` (+2 anchors).
	// Yields to any resolved `animate` and to `motion={null}`. The key is left out, not set to
	// `undefined`: a spread builds the attachment's effects for any value under it.
	const motionKey = createAttachmentKey();
	const rotate = rotateOnOpen(() => bond.isOpen, 180, { duration: 0.3, ease: 'anticipate' });
	const el: KernelElement = Kernel.element(rest, {
		preset: 'accordion.item.indicator',
		class: 'border-border pointer-events-none flex items-center justify-center',
		state: bond,
		layer: () => bond.props.presets?.indicator,
		// `data-controled-by` is the deprecated misspelling, still rendered for consumers selecting on
		// it (ADR 0011); `data-controlled-by` is the correct spelling.
		attrs: () => {
			const attrs = {
				id: bond.indicatorId,
				'data-controled-by': bond.accordionId,
				'data-controlled-by': bond.accordionId
			};
			return 'animate' in el.resolvedMotion() || rest().motion === null
				? attrs
				: { [motionKey]: rotate, ...attrs };
		}
	});
	return { el, leaf: Kernel.render(el), args: { accordionItem: bond } };
}

export function accordionItemBody(rest: Props, bond = itemBond('Body')) {
	// Real enter/exit transitions through the transition leaf. A body open at mount renders open
	// (`settled`); a body opened later animates.
	const motion = {
		enter: enterAccordionItemBody({ settled: () => bond.parent.settled }),
		exit: exitAccordionItemBody()
	};
	const el = Kernel.element(rest, {
		preset: 'accordion.item.body',
		class: 'box-content h-0 opacity-0',
		state: bond,
		layer: () => bond.props.presets?.body,
		motion: () => motion,
		attrs: () => ({ id: bond.bodyId, role: 'region', 'aria-labelledby': bond.headerId })
	});
	// Gated: `isOpen` reads the root's value list, so only a body whose state flipped re-dispatches.
	const open = $derived(bond.isOpen);
	return { el, leaf: Kernel.render(el), args: { accordionItem: bond }, open: () => open };
}
