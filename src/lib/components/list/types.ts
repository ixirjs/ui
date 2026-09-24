import type { Snippet } from 'svelte';
import type {
	RenderProps,
	Base,
	BondPresetLayers,
	SnippetProps,
	HtmlElementTagName
} from '$ixirjs/ui/authoring';
import type { PresetLike } from '$ixirjs/ui/preset';
import type { DividerProps } from '$ixirjs/ui/components/divider';

// List Snippet Props

export interface ListSnippetProps extends SnippetProps {}

export type ListChildren = Snippet;

/** Per-instance presentation layers for a List and the parts inside it. */
export interface ListPresets extends BondPresetLayers {
	root?: PresetLike;
	group?: PresetLike;
	item?: PresetLike;
	title?: PresetLike;
}

export interface ListRootProps<
	E extends HtmlElementTagName = 'ul',
	B extends Base = Base
> extends RenderProps<E, B, ListChildren> {
	/**
	 * Per-instance presentation overrides for this list's parts. Read by each part at its init: a
	 * slot added later reaches parts mounted after it, not the ones already rendered.
	 */
	presets?: ListPresets | undefined;
}

export interface ListGroupProps<
	E extends HtmlElementTagName = 'div',
	B extends Base = Base
> extends RenderProps<E, B, ListChildren> {}

export interface ListItemProps<
	E extends HtmlElementTagName = 'li',
	B extends Base = Base
> extends RenderProps<E, B, ListChildren> {}

export interface ListTitleProps<
	E extends HtmlElementTagName = 'h3',
	B extends Base = Base
> extends RenderProps<E, B, ListChildren> {}

export interface ListDividerProps<
	E extends HtmlElementTagName = 'div',
	B extends Base = Base
> extends DividerProps<E, B> {
	/** Content of this part. */
	children?: never;
}
