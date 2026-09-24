import { renderPropsRow, type PropDefinition } from '$docs/types';

export const portalSurfaceProps: PropDefinition[] = [
	{
		name: 'band',
		type: 'LayerInput | undefined',
		default: 'undefined',
		description:
			'Named elevation band the surface sits in. Bands order relative to each other, not by raw z-index.'
	},
	{
		name: 'children',
		type: 'PortalSurfaceChildren',
		default: 'undefined',
		description:
			'Ported content of the surface. The portal root is `pointer-events-none`, so page clicks pass through; interactive content must re-enable `pointer-events` on its own root.'
	},
	{
		name: 'order',
		type: 'LayerRelation | undefined',
		default: 'undefined',
		description:
			"Orders this surface against a portal-local layer anchor: `{ below }` sits one under the anchor's value, `{ above }` one over. A resolved relation wins over `rank`. Requires `band`: without one the surface resolves no elevation, so `order` is ignored."
	},
	{
		name: 'owner',
		type: 'OverlayLike | undefined',
		default: 'undefined',
		description: 'Overlay that owns this surface, so dismissal and focus restore route back to it.'
	},
	{
		name: 'portal',
		type: 'PortalTarget | undefined',
		default: 'undefined',
		description:
			'Target surface, by id or Bond. Omitted, it resolves to the ambient portal and then the root portal.'
	},
	{
		name: 'z-index',
		type: 'ZIndexInput | undefined',
		default: 'undefined',
		description:
			'Explicit z-index override. A number is added as an offset to the resolved band value; a function receives the resolved value and returns the final CSS z-index. Prefer `band` unless you have a specific stacking conflict. Offsets can reorder bands within a stacking context, but cannot escape ancestor stacking-context containment.'
	},
	renderPropsRow
];

export const portalOuterProps: PropDefinition[] = [
	{
		name: 'factory',
		type: '(props: PortalBondProps) => PortalBond',
		default: 'undefined',
		description: 'Replaces the Bond constructor, so a family can be extended or fused.'
	},
	{
		name: 'id',
		type: 'string',
		default: 'undefined',
		description: 'DOM id. Falls back to one derived from the Bond’s identity seed.'
	},
	renderPropsRow
];

export const portalInnerProps: PropDefinition[] = [renderPropsRow];

export const activePortalProps: PropDefinition[] = [
	{
		name: 'children',
		type: 'Snippet<[]>',
		default: 'undefined',
		description: 'Content of this part.'
	},
	{
		name: 'portal',
		type: 'PortalTarget | undefined',
		default: 'undefined',
		description:
			'Target surface, by id or Bond. Omitted, it resolves to the ambient portal and then the root portal.'
	}
];

export const teleportProps: PropDefinition[] = [
	{
		name: 'portal',
		type: 'PortalTarget | undefined',
		default: 'undefined',
		description:
			'Target surface, by id or Bond. Omitted, it resolves to the ambient portal and then the root portal.'
	},
	renderPropsRow
];
