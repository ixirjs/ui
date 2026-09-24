import type { Snippet } from 'svelte';
import type { RenderProps, Base, HtmlElementTagName } from '$ixirjs/ui/authoring';
import type { ToastBond, ToastBondProps } from './bond.svelte';
import type { StateChangeCallback } from '$ixirjs/ui/types';
import type { PresetLike } from '$ixirjs/ui/preset';
import type { BondPresetLayers } from '$ixirjs/ui/authoring';

/** Per-instance presentation layers for a Toast root and its parts. */
export interface ToastPresets extends BondPresetLayers {
	root?: PresetLike;
	title?: PresetLike;
	description?: PresetLike;
	close?: PresetLike;
}

/** Accessible names the Toast renders; each key falls back to its English default. */
export interface ToastLabels {
	/** The close control's name. @default 'Dismiss notification' */
	close: string;
}

/**
 * How a toast item announces itself. `'polite'` (the default) makes the item its own
 * `role="status"` region, so a toast rendered outside any live region is still announced.
 * `'off'` leaves announcing to the region the items render into — pass it when the region
 * carries `aria-live="polite"` (the `Toaster` pattern): a live region nested in another is
 * announced unreliably, and one inserted already filled often not at all. `'assertive'` makes
 * the item `role="alert"`, for errors that must interrupt.
 */
export type ToastPoliteness = 'off' | 'polite' | 'assertive';

// Snippet props
export interface ToastSnippetProps {
	toast: ToastBond | undefined;
}

export type ToastChildren = Snippet<[ToastSnippetProps]>;

export interface ToastRootProps<
	E extends HtmlElementTagName = 'div',
	B extends Base = Base
> extends RenderProps<E, B, ToastChildren> {
	/**
	 * Controls visibility. Bindable.
	 * @default true
	 */
	open?: boolean;
	/**
	 * Disables interaction and prevents the toast from opening.
	 * @default false
	 */
	disabled?: boolean;
	/** Hint for presets to show or hide a close affordance. */
	dismissible?: boolean;
	// Auto-dismiss duration in ms. Set to 0 to disable. Default: 0.
	/**
	 * Auto-dismiss delay in milliseconds. Set to 0 to disable auto-dismiss.
	 * @default 0
	 */
	duration?: number;
	/**
	 * Whether the item is a live region of its own. See {@link ToastPoliteness}.
	 * @default 'polite'
	 */
	politeness?: ToastPoliteness | undefined;
	/** Per-instance presentation overrides, one layer per part. */
	presets?: ToastPresets | undefined;
	/** Accessible-name overrides; a consumer `aria-label` on the part still wins. */
	labels?: Partial<ToastLabels> | undefined;
	/**
	 * Called when hover or focus pauses (`true`) or releases (`false`) the auto-dismiss timer.
	 * Bridges the pause to a timer the toast does not own, e.g. `toaster.pause(item.id)`.
	 */
	onpausechange?: ((paused: boolean) => void) | undefined;
	/** Native close event handler for the rendered element. */
	onclose?: ((event: Event) => void) | undefined;
	/** Called after a real open-state transition commits; close reasons are included when available. */
	onopenchange?: StateChangeCallback<boolean, ToastBond> | undefined;
	// Optional factory to construct a custom bond.
	/** Optional factory to supply a custom bond instance. */
	factory?: (props: ToastBondProps) => ToastBond;
}

export interface ToastTitleProps<
	E extends HtmlElementTagName = 'p',
	B extends Base = Base
> extends RenderProps<E, B, ToastChildren> {
	/** Additional click handler. Call ev.preventDefault() to suppress the built-in close behavior. */
	onclick?: ((ev: MouseEvent) => void) | undefined;
}

export interface ToastDescriptionProps<
	E extends HtmlElementTagName = 'p',
	B extends Base = Base
> extends RenderProps<E, B, ToastChildren> {}

export interface ToastCloseProps<
	E extends HtmlElementTagName = 'button',
	B extends Base = Base
> extends RenderProps<E, B, ToastChildren> {
	/** Native click event. */
	onclick?: ((event: MouseEvent) => void) | undefined;
	/** Native keydown event. */
	onkeydown?: ((event: KeyboardEvent) => void) | undefined;
}
