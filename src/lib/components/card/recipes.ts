/**
 * Card's parts as plain functions — the ONE definition of what each part does at init.
 *
 * Each `card-*.svelte` calls its recipe and renders the element; the `ixir()` Vite plugin's fusion
 * calls the same recipes from one generated component per static `<Card.Root>` subtree
 * (`fuse.json`). Two callers, one body, so a fused card cannot drift from the shipped one. Every
 * recipe runs during a component's init: `Kernel.element` and the context reads need an owner.
 */
import { pressKeydown } from '$ixirjs/ui/capability';
import { Kernel, type KernelContext } from '$ixirjs/ui/kernel/kernel.svelte';
import { getPreset } from '$ixirjs/ui/preset/context.svelte';
import type { Factory } from '$ixirjs/ui/types';
import { CardBond, CardContext } from './bond.svelte';

type Props = () => Record<string, unknown>;
type State = CardBond | KernelContext<CardBond> | undefined;

/**
 * The root's own props, each read live through a thunk. Thunks rather than getters on purpose: an
 * object literal with accessors takes V8's slow define path, and a second one beside `bondProps`
 * measured +0.45 µs per root on SSR. Defaults are applied here, so a caller may pass them raw.
 */
export type CardRootInput = {
	readonly disabled: () => boolean | undefined;
	readonly clickable: () => boolean | undefined;
	readonly onclick: () => ((event: MouseEvent) => void) | undefined;
	readonly onkeydown: () => ((event: KeyboardEvent) => void) | undefined;
	/** Read once, at init, by design. */
	readonly factory?: Factory<CardBond> | undefined;
};

/**
 * Builds and shares the Bond, then the root element. `id` is the root's `$props.id()`. Returns
 * `{ bond, el }` — the shape fusion expects of every root recipe.
 *
 * `unit.snippets` is fusion's answer to "can anything below read the card's context?": a fused card
 * whose every child is a fused part has no reader (the root is a literal element, so no renderer
 * either), and skips the share — on the server a context-map copy. Omitted, it is published.
 */
export function cardRoot(
	id: string,
	input: CardRootInput,
	rest: Props,
	unit: { snippets: boolean } = { snippets: true }
) {
	const disabled = () => input.disabled() ?? false;
	// Live props: the Bond reads through these getters, so a prop change is seen where it is read.
	const bondProps = {
		get id() {
			return id;
		},
		get disabled() {
			return disabled();
		},
		get clickable() {
			return input.clickable() ?? Boolean(input.onclick());
		}
	};
	const build = input.factory;
	const card = build ? build(bondProps) : CardBond.create(bondProps);
	if (unit.snippets) CardContext.share(card);

	const interactive = () =>
		!disabled() && Boolean(input.onclick() || input.onkeydown() || input.clickable());
	// Enter/Space on a clickable card call its `onclick`, after the consumer's own `onkeydown`,
	// which can cancel it by preventing default.
	const press = pressKeydown((event) => input.onclick()?.(event as unknown as MouseEvent));
	const keydown = (event: KeyboardEvent) => {
		input.onkeydown()?.(event);
		press(event);
	};

	const el = Kernel.element(rest, {
		preset: 'card',
		class: 'card bg-card border-border flex flex-col overflow-clip rounded-lg border shadow-sm',
		state: card,
		attrs: () => {
			const attrs: Record<string, unknown> = { id: card.rootId };
			if (card.isClickable) {
				attrs.role = 'button';
				if (!disabled()) attrs.tabindex = 0;
			}
			if (disabled()) {
				attrs['aria-disabled'] = true;
				attrs.class = 'opacity-50 cursor-not-allowed';
			}
			if (card.titleId) attrs['aria-labelledby'] = card.titleId;
			if (card.descriptionId) attrs['aria-describedby'] = card.descriptionId;
			if (interactive()) {
				attrs.onclick = input.onclick();
				attrs.onkeydown = keydown;
			}
			return attrs;
		}
	});
	return { bond: card, el };
}

// The leaves take the Bond when the caller has it (fusion) and the context HANDLE otherwise, which
// the Kernel resolves only if something reads it (L4) — so a shipped header makes no context read.

export const cardHeader = (props: Props, state: State = CardContext) =>
	Kernel.element(props, {
		preset: 'card.header',
		class: 'card-header border-border flex flex-col space-y-1.5 px-4 py-4',
		state
	});

/** Optional context: a bare title renders without a root; with one, it hands the root its id. */
export function cardTitle(props: Props, card: CardBond | undefined = CardContext.get()) {
	const id = card ? Kernel.id(card.id, 'card-title') : undefined;
	if (card) card.titleId = id;
	return Kernel.element(props, {
		preset: 'card.title',
		class: 'card-title border-border text-lg leading-none font-semibold tracking-tight',
		state: card,
		attrs: () => (id ? { id } : {})
	});
}

export const cardSubtitle = (props: Props, state: State = CardContext) =>
	Kernel.element(props, {
		preset: 'card.subtitle',
		class: 'card-subtitle border-border text-sm font-medium text-gray-600',
		state
	});

/** As the title: hands the root its id when there is one. */
export function cardDescription(props: Props, card: CardBond | undefined = CardContext.get()) {
	const id = card ? Kernel.id(card.id, 'card-description') : undefined;
	if (card) card.descriptionId = id;
	return Kernel.element(props, {
		preset: 'card.description',
		class: 'card-description border-border text-sm text-gray-500',
		state: card,
		attrs: () => (id ? { id } : {})
	});
}

/**
 * `card.content` stays the base, so a theme that never names `card.body` renders as before (and
 * keeps the static lane: an unset layer yields nothing); a theme that sets `card.body` layers on
 * top. Read once at init, because `getPreset` may read context.
 */
export function cardBody(props: Props, state: State = CardContext) {
	const bodyLayer = getPreset('card.body');
	return Kernel.element(props, {
		preset: 'card.content',
		class: 'card-content border-border px-4 pb-4',
		state,
		layer: () => bodyLayer
	});
}

export const cardMedia = (props: Props, state: State = CardContext) =>
	Kernel.element(props, {
		preset: 'card.media',
		class: 'card-media border-border overflow-hidden',
		state
	});

export const cardFooter = (props: Props, state: State = CardContext) =>
	Kernel.element(props, {
		preset: 'card.footer',
		class: 'card-footer border-border flex items-center gap-2 px-4 pb-4',
		state
	});
