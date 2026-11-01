export * from './types';
export * as Portal from './instance/atoms';
export {
	PortalBond,
	PortalContext,
	type PortalBondProps,
	type PortalElevationEntry
} from './instance/bond.svelte';
export { default as ActivePortal } from './mounting/active-portal.svelte';
export { port } from '$ixirjs/ui/utils/port';
export { default as Teleport } from './mounting/teleport.svelte';
export { default as PortalSurface } from './surface/portal-surface.svelte';
export {
	LAYER_BASE,
	resolveZIndexOffset,
	type LayerName,
	type LayerInput,
	type LayerRelation,
	type ZIndexInput
} from './layering/elevation';
export * from './registry';
