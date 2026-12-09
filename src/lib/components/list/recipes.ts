/**
 * List's parts as plain functions — the ONE definition of what each part does at init.
 *
 * Each `list-*.svelte` calls its recipe and renders through its leaf; the `ixir()` Vite plugin's
 * fusion calls the same recipes from one generated component per static `<List.Root>` subtree
 * (`fuse.json`). Every part is polymorphic by contract (`as`/`base`), so every recipe returns
 * `{ el, leaf, args }` and dispatches. Every recipe runs during a component's init: `Kernel.element`
 * and the context reads need an owner.
 */
import type { Base } from '$ixirjs/ui/authoring';
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import {
	DIVIDER_CLASS,
	dividerOrientationClass
} from '$ixirjs/ui/components/divider/divider-class';
import { ListContext, type ListShared } from './context';
import { LIST_ITEM_AS, LIST_ITEM_CLASS } from './item-class';
import type { ListPresets } from './types';

type Props = () => Record<string, unknown>;

/** The root's own props, each read live through a thunk (an accessor literal is V8's slow path). */
export type ListRootInput = {
	readonly presets: () => ListPresets | undefined;
	readonly as: () => string | undefined;
	readonly base: () => Base | undefined;
};

/**
 * Shares the presets, then the root element. `id` is unused: a list derives no part ids. Shared
 * unconditionally, even fused: every part dispatches, so a consumer `base` renderer below may read it.
 */
export function listRoot(_id: string, input: ListRootInput, rest: Props) {
	const list = ListContext.share({
		get presets() {
			return input.presets();
		}
	});
	const el = Kernel.element(rest, {
		preset: 'list.root',
		class: 'flex flex-col',
		layer: () => list.presets?.root,
		as: () => input.as() ?? 'ul',
		base: input.base
	});
	return { bond: list, el, leaf: Kernel.render(el), args: undefined };
}

// The leaves read `as`/`base` from their props, which the Kernel keeps off the element; the context
// is optional, so a part outside a list still renders.

export function listGroup(rest: Props, list: ListShared | undefined = ListContext.get()) {
	const el = Kernel.element(rest, {
		preset: 'list.group',
		class: 'rounded-b-inherit rounded-t-inherit border-border flex flex-col',
		layer: () => list?.presets?.group,
		as: () => (rest().as as string | undefined) ?? 'div',
		base: () => rest().base as Base | undefined
	});
	return { el, leaf: Kernel.render(el), args: undefined };
}

/**
 * The base class comes from `item-class` so a part that renders an item WITHOUT mounting this
 * component — `Select.Item`, `DropdownMenu.Item` — cannot drift from it.
 */
export function listItem(rest: Props, list: ListShared | undefined = ListContext.get()) {
	const el = Kernel.element(rest, {
		preset: 'list.item',
		class: LIST_ITEM_CLASS,
		layer: () => list?.presets?.item,
		as: () => (rest().as as string | undefined) ?? LIST_ITEM_AS,
		base: () => rest().base as Base | undefined
	});
	return { el, leaf: Kernel.render(el), args: undefined };
}

export function listTitle(rest: Props, list: ListShared | undefined = ListContext.get()) {
	const el = Kernel.element(rest, {
		preset: 'list.title',
		class: 'mb-1 flex w-full px-6 py-1 font-medium',
		layer: () => list?.presets?.title,
		as: () => (rest().as as string | undefined) ?? 'h3',
		base: () => rest().base as Base | undefined
	});
	return { el, leaf: Kernel.render(el), args: undefined };
}

/**
 * Renders the divider element itself rather than mounting `<Divider>` (one boundary and a props
 * spread less per list). The list's tighter margin rides the part's own class, after the divider's
 * orientation classes; a consumer `preset` still replaces `list.divider`. `vertical`/`transparent`
 * are its own props, never attributes: taken out of the props only when present, so a plain divider
 * allocates nothing. Reads no context.
 */
export function listDivider(rest: Props) {
	const props: Props = () => {
		const all = rest();
		if (!('vertical' in all || 'transparent' in all)) return all;
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		const { vertical, transparent, ...others } = all;
		return others;
	};
	const el = Kernel.element(props, {
		preset: 'list.divider',
		class: DIVIDER_CLASS,
		as: () => (rest().as as string | undefined) ?? 'div',
		base: () => rest().base as Base | undefined,
		attrs: () => {
			const vertical = (rest().vertical as boolean | undefined) ?? false;
			const transparent = (rest().transparent as boolean | undefined) ?? false;
			return {
				class: `${dividerOrientationClass(vertical, transparent)} ${vertical ? 'mx-1' : 'my-1'}`
			};
		}
	});
	return { el, leaf: Kernel.render(el), args: undefined };
}
