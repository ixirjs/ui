# Portal correction review — 2026-09-21

## Approved breaking exception: remove ZLayer

The user explicitly requested “ZLayer should be removed” and approved implementation of the
correction plan. This is a scoped exception to ADR 0011, not a general removal policy.

Today, consumers can import `ZLayer` from the root or portal entry and construct/share layers,
register bands, and register/read anchors. Those expressions intentionally cease to be supported.
Internal runtime consumers have migrated; the removed class tests exercised the obsolete parent
chain, while retained elevation tests cover offsets, scoped bands and portal-local anchors.
External consumers are not exhaustively inventoried.

Migration: use `PortalsBond.registerBand`/`band` for registry bands, `PortalBond.anchor`/`readAnchor`
for local anchors, and `PortalBond.elevation` or `PortalSurface` for surface elevation. Nesting is
represented by portal containment, not an additive legacy layer chain. The implementation file
`layering/z-layer.svelte` is removed; shared types/helpers retain their public barrel names and now
live in `layering/elevation`. Any consumer of the old implementation path must migrate as well.

Rollback: revert this removal and restore the original class, exports and portal-local context
reset together. Do not restore only a declaration-compatible facade with different behavior.
The frozen baseline and frozen consumer fixtures remain unchanged. Exact API reviews acknowledge
the removal; they do not claim backward compatibility for `ZLayer` consumers.

## Retained additions: today / tomorrow

- **Resolved popup target.** Today `popup.portalBond` exposes the owner-resolved target used by the
  surface and clipping boundary; missing targets follow existing ambient/root fallback. Identity
  is the actual portal, and live target changes remain reactive. The independent `PopupOverlay`
  contract makes the new member optional so existing structural implementers need not provide it.
  Tomorrow another popup family may expose targeting; evolve through the same optional member
  and existing target semantics, without adding required implementer fields.
- **Sink readiness.** Today direct `portal.sink = node` and Inner attachment writes update one
  authoritative reactive value. `sinkReady` reflects that value; `waitForSink()` resolves with the
  current or next assigned sink and stays pending if none arrives. Clearing/replacing the sink
  preserves stale-cleanup protection. Readiness does not promise mounted overlay content.
  Tomorrow cancellable waits may be needed; an optional signal/options parameter can add that
  behavior while retaining no-argument calls and the existing promise result contract.
- **Modal capture.** Today `useModalRoot()` provides a live getter and guarded attachment cleanup
  shared by the three modal roots. Modal effects react to element arrival without owning a second
  lifecycle. Tomorrow additional modal roots can adopt this helper without changing existing
  callers. The development diagnostic waits 100ms, cancels on close/teardown, and warns once per
  owner; it is not a scheduling guarantee or a substitute for surface capture.

Evidence: portal instance and elevation specs; portal sink-timing specs; popup target-flip clipping
spec; existing modal-family specs; API declaration and packed-consumer checks.
