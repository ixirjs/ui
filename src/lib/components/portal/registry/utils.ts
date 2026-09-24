import type { RootPortals } from '$ixirjs/ui/components/root/types';
import type { PortalBond } from '$ixirjs/ui/components/portal/instance/bond.svelte';
import type { PortalsBond } from './bond.svelte';

/** The portal id every <Root> opens at its host — the last-resort teleport fallback. */
export const ROOT_PORTAL_ID = 'root.l0' as const;

// The one reading path over the registry: a string is looked up, a PortalBond passes through
// (so a directly-supplied bond resolves even with no <Portals> ancestor). Keep it the only one.
//
// Contract: a `PortalBond` is an *already-resolved* target. Popup families resolve the raw target
// once, at the overlay owner (`PopupBond.portalBond`), and hand the bond down so the surface, the
// floating boundary and ActivePortal agree on one sink. The generic parts (`PortalSurface`,
// `ActivePortal`, `Teleport`) re-resolve reactively each render because they also stand alone
// outside an overlay owner — that stays a single registry `get`, so a string id is cheap anywhere.
export function resolvePortal(
	portals: PortalsBond | undefined,
	idOrBond: string | PortalBond | undefined
): PortalBond | undefined {
	if (typeof idOrBond === 'string') return portals?.getPortal(idOrBond);
	return idOrBond;
}

// The default mounting rule for teleported portal content: an explicit target wins,
// otherwise use the ambient portal shared through context, otherwise fall back to the
// root portal registered by <Root>. Unknown string ids deliberately fall through to the
// ambient/root fallback so nested overlays keep their containment when a local target is absent.
export function resolveTeleportTarget(
	portals: PortalsBond | undefined,
	idOrBond: string | PortalBond | undefined,
	ambient: PortalBond | undefined,
	rootId: RootPortals = ROOT_PORTAL_ID
): PortalBond | undefined {
	return resolvePortal(portals, idOrBond) ?? ambient ?? portals?.getPortal(rootId);
}

export function hasUnresolvedExplicitTarget(
	portals: PortalsBond | undefined,
	idOrBond: string | PortalBond | undefined
): boolean {
	return idOrBond !== undefined && resolvePortal(portals, idOrBond) === undefined;
}

export function describePortalTarget(idOrBond: string | PortalBond | undefined): string {
	if (typeof idOrBond === 'string') return ` portal="${idOrBond}"`;
	if (idOrBond) return ' portal={PortalBond}';
	return '';
}
