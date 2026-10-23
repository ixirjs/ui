import type { Snippet } from 'svelte';
import type { RenderProps, Base, SnippetProps } from '$ixirjs/ui/authoring';
import type { Factory, StateChangeCallback } from '$ixirjs/ui/types';
import type { PresetLike } from '$ixirjs/ui/preset';
import type { BondPresetLayers } from '$ixirjs/ui/authoring';
import type { CollapsibleBond } from './bond.svelte';

// Extension points: merge custom props into collapsible parts by augmenting these interfaces.
export interface CollapsibleRootExtendProps {}

export interface CollapsibleHeaderExtendProps {}

export interface CollapsibleBodyExtendProps {}

export interface CollapsibleIndicatorExtendProps {}

/** Per-instance presentation layers for a Collapsible root and its parts. */
export interface CollapsiblePresets extends BondPresetLayers {
	root?: PresetLike;
	header?: PresetLike;
	body?: PresetLike;
	indicator?: PresetLike;
}

// Snippet props
export interface CollapsibleSnippetProps extends SnippetProps {
	collapsible: CollapsibleBond;
}

export type CollapsibleChildren = Snippet<[CollapsibleSnippetProps]>;

export type CollapsibleRootProps = RenderProps<'div', Base, CollapsibleChildren> &
	CollapsibleRootExtendProps & {
		/**
		 * Whether the collapsible is open. Supports two-way binding with bind:open.
		 * @default false
		 */
		open?: boolean;
		/** Current value of the control. */
		value?: string;
		/** Arbitrary payload carried on the Bond, returned by lookups and snippet props. */
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		data?: any;
		/**
		 * Disable the collapsible, preventing user interaction
		 * @default false
		 */
		disabled?: boolean;
		/** Replaces the Bond constructor, so a family can be extended or fused. */
		factory?: Factory<CollapsibleBond>;
		/** Per-instance presentation overrides, one layer per part. */
		presets?: CollapsiblePresets | undefined;
		/** Semantic callback; runs after the open state commits, not when the toggle is clicked. */
		onopenchange?: StateChangeCallback<boolean, CollapsibleBond>;
	};

export type CollapsibleHeaderProps = RenderProps<'div', Base, CollapsibleChildren> &
	CollapsibleHeaderExtendProps;

export type CollapsibleBodyProps = RenderProps<'div', Base, CollapsibleChildren> &
	CollapsibleBodyExtendProps & {
		/**
		 * Builds the content at mount even while closed — for a `bind:this`, a mount-time read, or
		 * server-rendered content. By default it is built on its first open, then kept. Read once.
		 */
		eager?: boolean;
	};

export type CollapsibleIndicatorProps = RenderProps<'div', Base, CollapsibleChildren> &
	CollapsibleIndicatorExtendProps;
