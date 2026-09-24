# Portal runtime

The containment-first portal model: a portal is a **place inside the current DOM/stacking
context**, not a detach to `<body>` and not the native top layer. Overlay content is ported into
that place; the place itself stays physically inside its host, so nested overlays scroll, clip,
flip, shift and stack with the surface they belong to. Rationale and the rejected alternatives:
`docs/adr/0007-portal-containment-over-top-layer-and-body-detach.md`.

## The three moving parts

| Layer       | Owns                                                                     |
| ----------- | ------------------------------------------------------------------------ |
| `registry/` | `<Portals>` — portals by id, named elevation bands, the overlay stack    |
| `instance/` | `<Portal.Outer>` / `<Portal.Inner>` — the in-place element and its sink  |
| `mounting/` | `<Teleport>`, `<ActivePortal>`, `port()` — moving nodes, ambient context |
| `surface/`  | `<PortalSurface>` — a banded, ranked, elevated, teleporting surface      |
| `layering/` | `LAYER_BASE`, `resolveZIndexOffset` — band defaults and z-offset math    |

`PortalBond` is the per-portal state (its sink, local layer anchors, elevation). `PortalsBond` is
the per-app-root registry. `<Root>` opens the registry and a host portal (`ROOT_PORTAL_ID`,
`'root.l0'`).

## Resolving a target

`resolveTeleportTarget` is the one reading path over the registry:

1. an explicit target — a registered id, or a passed-through `PortalBond`;
2. the **ambient** portal shared through context by an enclosing `ActivePortal`;
3. the **root** portal (`root.l0`).

An explicit string id that does not resolve deliberately falls through to the ambient/root
fallback, so nested overlays keep their containment when a local target is absent. DEV warns for
that case (`hasUnresolvedExplicitTarget`) rather than failing silently.

Popup families resolve the raw target **once, at the owner** (`PopupBond.portalBond`) and hand the
bond down, so the surface, the floating boundary and `ActivePortal` agree on one sink. The generic
parts (`PortalSurface`, `Teleport`, `ActivePortal`) re-resolve reactively because they also stand
alone; that stays a single registry `get`.

## The sink is one element, `sinkElement`

The `<Portal.Inner>` element is both the teleport **sink** and the floating-ui **boundary**.
`PortalBond.sinkElement` is the canonical name; `boundaryElement` aliases it for the floating role.
`Portal.Inner` captures it with an attachment and clears it through an identity-guarded cleanup, so
a stale teardown cannot clear a newer sink.

## Pointer events

`portal-root` is `pointer-events-none`, so page clicks pass through when no overlay claims the
surface. Everything ported in inherits that — overlays and standalone surfaces re-enable
`pointer-events` on their interactive content root (`pointer-events-auto`) when they want to
intercept input.

`sinkReady` and `waitForSink()` signal **sink availability only** — not that overlay content has
mounted. Observe mounted content through its own attachment or `onmount`. A pending waiter is
retained until the next capture; nothing cancels it.

## Elevation

`band` places a surface in a named band (`LAYER_BASE`: `base`, `positioned`, `modal`, `ambient`).
`rank` orders open overlays within a band+scope. `order` (`{ below }`/`{ above }`) resolves against
a portal-local anchor and, when it resolves, wins over `rank`. **`order` and `z-index` require
`band`** — without one the surface resolves no elevation and DEV warns. Bands order relative to
each other; offsets can reorder within a stacking context but cannot escape ancestor containment.

## Cost notes

- `PortalsBond.rankOf` is O(overlays): a surface's rank depends on every other member of its
  band+scope, and every mounted surface subscribes to the stack through it. Fine at the one-to-three
  overlays an app keeps open; a central rank published per membership change is the shape to reach
  for if that grows.
- A target flip between two live sinks re-ports through the element update (the rebuilt `teleport`
  attachment), not a declared dependency — keep a target-derived read on the part.

## Verification

`bun run test:unit -- --run src/lib/components/portal` covers target resolution, porting and sink
timing, elevation/rank retention, and sink readiness. Family behavior lives in each family's own
suite (`popover/popover-portal.svelte.spec.ts` pins a live target flip).
