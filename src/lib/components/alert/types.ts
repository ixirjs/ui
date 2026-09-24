import type { Snippet } from 'svelte';
import type { RenderProps, Base, SnippetProps } from '$ixirjs/ui/authoring';
import type { Factory, StateChangeCallback } from '$ixirjs/ui/types';
import type { PresetLike } from '$ixirjs/ui/preset';
import type { BondPresetLayers } from '$ixirjs/ui/authoring';
import type { AlertBond } from './bond.svelte';

/** Per-instance presentation layers for an Alert root and its parts. */
export interface AlertPresets extends BondPresetLayers {
	root?: PresetLike;
	icon?: PresetLike;
	title?: PresetLike;
	description?: PresetLike;
	content?: PresetLike;
	actions?: PresetLike;
	close?: PresetLike;
}

/** Accessible names the Alert renders; each key falls back to its English default. */
export interface AlertLabels {
	/** The close button's name. @default 'Dismiss alert' */
	close: string;
}

// Alert Snippet Props
export interface AlertSnippetProps extends SnippetProps {
	alert: AlertBond;
}

export type AlertChildren = Snippet<[AlertSnippetProps]>;

// Alert Root Props
export interface AlertRootProps extends RenderProps<'div', Base, AlertChildren> {
	/**
	 * Disable interaction with the alert (e.g., prevent close button)
	 * @default false
	 */
	disabled?: boolean;
	/** Extra capabilities composed onto this Bond at construction. */
	extend?: Record<string, unknown>;
	/** Custom factory for the alert bond, enabling advanced behavioral customization */
	factory?: Factory<AlertBond>;
	/**
	 * Whether the alert is shown. `Alert.CloseButton` closes it, and a closed alert renders
	 * nothing. Supports two-way binding with `bind:open`.
	 * @default true
	 */
	open?: boolean;
	/** Semantic callback; runs after the open state commits. */
	onopenchange?: StateChangeCallback<boolean, AlertBond> | undefined;
	/** Per-instance presentation overrides, one layer per part. */
	presets?: AlertPresets | undefined;
	/** Accessible-name overrides; a consumer `aria-label` on the part still wins. */
	labels?: Partial<AlertLabels> | undefined;
}

// Alert Sub-component Props

export interface AlertContentProps extends RenderProps<'div', Base, AlertChildren> {}

export interface AlertTitleProps extends RenderProps<'div', Base, AlertChildren> {}

export interface AlertDescriptionProps extends RenderProps<'div', Base, AlertChildren> {}

export interface AlertIconProps extends RenderProps<'div', Base, AlertChildren> {}

export interface AlertActionsProps extends RenderProps<'div', Base, AlertChildren> {}

export interface AlertCloseButtonProps extends RenderProps<'button', Base, AlertChildren> {}
