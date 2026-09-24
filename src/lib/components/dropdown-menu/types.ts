import type { Snippet } from 'svelte';
import type { RenderProps, Base, HtmlElementTagName } from '$ixirjs/ui/authoring';
import type { OmitKey } from '$ixirjs/ui/types';
import type { PopoverPresets, PopoverRootProps } from '$ixirjs/ui/components/popover';
import type { PresetLike } from '$ixirjs/ui/preset';
import type { StateChangeCallback } from '$ixirjs/ui/types';
import type { DropdownMenuBond } from './bond.svelte';

/** Per-instance presentation layers for DropdownMenu's bonded parts. */
export interface DropdownMenuPresets extends PopoverPresets {
	item?: PresetLike;
}

/** Extension point: augment to add consumer props to `DropdownMenuRootProps` (a type alias cannot be merged). */
export interface DropdownMenuRootExtendProps {}

export type DropdownMenuRootProps = OmitKey<
	PopoverRootProps,
	'onopenchange' | 'presets' | 'children'
> &
	DropdownMenuRootExtendProps & {
		/** Per-instance presentation overrides for this family’s compound slots. */
		presets?: DropdownMenuPresets | undefined;
		/** Semantic callback; runs after the open state commits, not when the trigger is clicked. */
		onopenchange?: StateChangeCallback<boolean, DropdownMenuBond> | undefined;
		/** Content receives this family's shared state. */
		children?: Snippet<[{ popover: DropdownMenuBond }]>;
	};

export interface DropdownMenuTriggerProps<
	T extends HtmlElementTagName = 'button',
	B extends Base = Base
> extends RenderProps<T, B> {}

export interface DropdownMenuContentProps<
	E extends HtmlElementTagName = 'div',
	B extends Base = Base
> extends RenderProps<E, B> {}
