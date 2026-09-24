import type { Snippet } from 'svelte';
import type { Base, HtmlElementTagName, RenderProps, SnippetProps } from '$ixirjs/ui/authoring';
import type { Factory } from '$ixirjs/ui/types';
import type { PortalBond } from './instance/bond.svelte';
import type { RootPortals } from '$ixirjs/ui/components/root/types';
import type { OverlayLike } from '$ixirjs/ui/components/overlay/model.svelte';
import type { LayerInput, LayerRelation, ZIndexInput } from './layering/elevation';

export type PortalId = RootPortals | (string & {});
export type PortalTarget = PortalId | PortalBond;

export interface PortalSnippetProps extends SnippetProps {
	portal: PortalBond;
}

export type PortalChildren = Snippet<[PortalSnippetProps]>;

export interface PortalOuterExtendProps {}

export interface TeleportExtendProps {}

export type PortalOuterProps = RenderProps<'div', Base, PortalChildren> &
	PortalOuterExtendProps & {
		/** DOM id. Falls back to one derived from the Bond’s identity seed. */
		id: PortalId;
		/** Content of this part. */
		children?: PortalChildren;
		/** Replaces the Bond constructor, so a family can be extended or fused. */
		factory?: Factory<PortalBond>;
	};

export type PortalInnerProps = RenderProps<'div', Base, PortalChildren>;

export type ActivePortalProps = {
	/** Target surface, by id or Bond. Omitted, it resolves to the ambient portal and then the root portal. */
	portal?: PortalTarget | undefined;
	/** Content of this part. */
	children?: Snippet;
};

export type TeleportProps<
	E extends HtmlElementTagName = 'div',
	B extends Base = Base,
	Children extends Snippet<unknown[]> = PortalChildren
> = RenderProps<E, B, Children> &
	TeleportExtendProps & {
		/** Target surface, by id or Bond. Omitted, it resolves to the ambient portal and then the root portal. */
		portal?: PortalTarget | undefined;
	};

export type PortalSurfaceChildren = Snippet<[{ portal: PortalBond; z: number | undefined }]>;

export interface PortalSurfaceProps<
	E extends HtmlElementTagName = 'div',
	B extends Base = Base
> extends RenderProps<E, B, PortalSurfaceChildren> {
	/** Target surface, by id or Bond. Omitted, it resolves to the ambient portal and then the root portal. */
	portal?: PortalTarget | undefined;
	/** Overlay that owns this surface, so dismissal and focus restore route back to it. */
	owner?: OverlayLike | undefined;
	/** Named elevation band the surface sits in. Bands order relative to each other, not by raw z-index. */
	band?: LayerInput | undefined;
	/**
	 * Orders this surface against a portal-local layer anchor: `{ below }` sits one under the
	 * anchor's value, `{ above }` one over. A resolved relation wins over `rank`.
	 *
	 * Requires `band`: without one the surface resolves no elevation, so `order` is ignored.
	 */
	order?: LayerRelation | undefined;
	/**
	 * Explicit z-index override. A number is added as an offset to the resolved band value; a
	 * function receives the resolved value and returns the final CSS z-index. Prefer `band` unless
	 * you have a specific stacking conflict. Offsets can reorder bands within a stacking context,
	 * but cannot escape ancestor stacking-context containment.
	 */
	'z-index'?: ZIndexInput | undefined;
	/**
	 * Ported content of the surface. The portal root is `pointer-events-none`, so page clicks pass
	 * through; interactive content must re-enable `pointer-events` on its own root.
	 */
	children?: PortalSurfaceChildren;
}
