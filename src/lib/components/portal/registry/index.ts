export { default as Portals } from './portals.svelte';
export {
	PortalsBond,
	PortalsContext,
	type PortalsProps,
	type PortalsStateProps
} from './bond.svelte';
export {
	describePortalTarget,
	resolvePortal,
	resolveTeleportTarget,
	ROOT_PORTAL_ID
} from './utils';
