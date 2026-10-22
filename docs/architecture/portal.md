# Portal system — design note & convergence spec

One place where every decision about the portal system and its seams is recorded, _why_ it is that
way, and the gate that keeps it true. A future improvement pass validates the code against this
note; a finding not covered here is a spec gap, and the new-finding protocol (§7) encodes it before
fixing the code, so the spec is monotone and passes converge.

**Scope:** `components/portal/**` (registry, instance, layering, mounting, surface), the overlay
stack + `OverlayLike` + the shared `PopupBond`, `Root`'s ambient portal, `attachments/portal`, and
the `port` primitive (`utils/port.ts`). Whole-library application of the same method is future work.

---

## 1. Finding ledger — every category the four review rounds produced

| #   | Category                 | Representative findings                                                      | Absorbed decision                                                                                                                                               | Enforcing gate                                 |
| --- | ------------------------ | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ---- |
| C1  | Naming / single-source   | `sinkElement` vs `boundaryElement`; `root.l0` literal duplicated             | One canonical name per concept; aliases only with a stated reason; every magic constant single-sourced (`ROOT_PORTAL_ID`)                                       | `root-identity-audit.spec.ts`, `D1`            |
| C2  | Doc gaps                 | portal folder had no README; pointer-events opt-in undocumented              | README per folder mandatory; props documented at the prop; behavior documented at the mechanism, not restated per call site (the re-port mechanism is in §3 L3) | `sync-props`, `D2`                             |
| C3  | Silent misbehavior       | `order` inert without `band`; pointer-events silently off                    | Every conditionally-active behavior is active, DEV-warns, or documented — never silent                                                                          | band-warning spec, `D3`                        |
| C4  | Reactivity contract      | plain `#topOverlay`; plain `#disposed` — the retained-rank guard never fired | All state that gates a guard/effect/derived is `$state`; every behavioral guard ships a reaction test that fails when the guard is inert                        | real-owner dispose spec + liveness probe, `D4` |
| C5  | Layering inversion       | `attachments/portal` → `components/portal/mounting/port`                     | Primitives live at the bottom (`utils/`); infra never imports family folders                                                                                    | `layer-arrow-audit.spec.ts`                    |
| C6  | Dead / vestigial surface | `waitForSink`                                                                | undefined headroom, `resetOverlayStackForTest`, `boundaryElement` alias, `port()` unconditional remove                                                          | Rationalized in place, §4 registry             | `D6` |
| C7  | Latent scale             | `rankOf` O(n) per surface (fixed: per-overlay cell); flat-band renumbering   | Every non-Collection O(n) structure states its bound + gate status at the structure                                                                             | `rankOf` comment + `D7`                        |
| C8  | Structural accidents     | barrel-value import cycle (portal)                                           | Internal seams import direct files; barrels at family boundaries only                                                                                           | `no-restricted-imports` + audits               |
| C9  | Fix did not fire         | F3 dead until the second pass                                                | Folded into C4 — a guard's proof is its reaction test                                                                                                           | —                                              |
| C10 | Collateral churn         | lane-triage `path:line` refs shifted 4× under doc edits                      | Code refs are content-anchored (`lane-justification:` markers)                                                                                                  | `family-lane-audit.spec.ts`                    |

---

## 2. Reading order (what is what)

- **L0 `utils/port`** — the re-parent primitive. One implementation, one spec.
- **L0 `layering/elevation.ts`** — `LAYER_BASE` (folded 0 / positioned 10 / modal 20 / ambient 30)
  plus `'z-index'` offsets. **z is a derived output, never stored**: a surface's
  z = band base + rank offset, computed by `PortalBond.elevation`.
- **L1 `registry/bond.svelte.ts`** — the per-app-root `PortalsBond`: portals by id, named bands,
  the open-overlay stack. Overlay stack is mount-ordered; Escape/outside-press act on the top.
- **L2 `instance/bond.svelte.ts`** — `PortalBond`: the sink (`Portal.Inner` element), layer anchors,
  elevation resolution. `Portal.Outer`/`Portal.Inner`/`PortalHost` render the sink subtree.
- **L3 `mounting/`** — `Teleport` (declarative `port`), `ActivePortal`, the shared re-port mechanism.
- **L4 `surface/portal-surface.svelte`** — one surface per overlay: band/host/order/owner props,
  enrollment + elevation + content porting.
- **L5 integration** — `Root` shares a `PortalsBond` and hosts the ambient portal
  (`ROOT_PORTAL_ID`); overlay families' bonds satisfy `OverlayLike` (incl. optional `isDisposed`).
- **L6 docs** — this note, the portal README, `docs/api/reviews.json`.

---

## 3. The layer contract

### L0 — Primitives (bottom)

- **`port(node, target)`** is the single re-parent primitive. `Teleport`, `PortalSurface` and the
  Kernel attachment surface all route through it. It lives in `utils/` (not a family folder) so
  infra never imports `components/` — C5. The public `components/portal` barrel re-exports it
  unchanged (`export { port } from '$ixirjs/ui/utils/port'`); the Kernel attachment re-exports it
  again for the curried `portal(target)` spelling.
- **Elevation** is family vocabulary (bands are portal concepts), so it stays in
  `components/portal/layering`. Invariant: z derived, never stored.
- **Identity**: `ROOT_PORTAL_ID = 'root.l0'` (registry/utils.ts) is the single source of the host
  seed; `<Root>` and `resolveTeleportTarget` share it. Part ids flow from
  `Kernel.id(this.id, '<family>-<part>')`; SSR-deterministic, survive hydration.
- Does NOT own: band semantics (that is L1), readiness (that is L2).

### L1 — Registry (`PortalsBond`)

- Overlay stack is mount-ordered; `enroll` returns the detach thunk; **clone-on-enroll idempotence**
  is intentional (Svelte may run an effect's cleanup after its body has re-entered — ref-counting
  the live entry in place would double-decrement). O(entry) copy per enroll; fine.
- **`#topOverlay = $state.raw`**; `isTopOverlay` tracks, so a call-time predicate and a derived
  render read agree (C4 — the value is always replaced, never mutated in place).
- **`rankOf` is O(1) and reads one per-overlay cell** (2026-10-22). Ranks are computed once per
  membership change and written only where one moved, so enrolling a surface on top of n others
  invalidates none of them. It used to scan the stack, which subscribed every open surface to every
  enrollment: n open popovers mounting together cost O(n²) invalidations (`mark_reactions` 4246 per
  popover at n=200, now 26 flat; `bench:vs-shadcn:primitives popover`). `PortalSurface` creates its
  owner's cell at init, because Svelte does not track a signal inside the derived that created it; a
  reader that skips that follows a registry-wide signal until the cell's first write.
  **Flat-band bound (F2):** a single band of N surfaces is dense; a membership change renumbers the
  band in O(stack size) plain work. Not a child Collection under one Bond, so `bench:growth` does not
  apply — the bound is documented, not gated.
- Boundary: the registry owns **structural** invariants (enrollment lifecycle, idempotence). Prop
  semantics (`order`/`z-index` without a `band`) are validated by the props' consumer,
  `PortalSurface` — the registry only ever sees resolved bands.
- Multi-registry: two `<Portals>` (left/right split) both enrol into their own stack; covered by
  `bond.svelte.spec.ts`.

### L2 — Instance (`PortalBond`, sink)

- **The sink is `#sink = $state()`** and MUST stay `$state`: transition effects track it and wake
  when a late sink lands (C4). `setSink`/`clearSink` are the only writers; `waitForSink()` is the
  promise spelling of readiness.
- **`waitForSink()` `| undefined` headroom is intentional**: a pending waiter is retained until the
  next capture, nothing cancels it; it signals sink availability only, not surface mounting
  (observed through the surface's attachment/onmount instead).
- `Portal.Outer` delegates readiness/elevation to the bond; there is exactly one resolution path
  (no double re-resolve). `PortalHost`/`PortalSurface` report `persistent` differently: hosted
  surfaces hide by attribute, so an `exit` onto one would never fire — DEV warns (C3); the two hosts
  forward `presetLayer`/`defaults` from the outer part's props packet (they own no preset slot of
  their own).

### L3 — Mounting

- **The re-port mechanism, stated once**: the attachment rides its own key, minted once so the node
  is not re-ported per invalidation; a target flip between two _live_ sinks still moves the node
  because the port closure is rebuilt each render over the current target and Svelte re-installs a
  changed attachment value (old cleanup, then the new fn). The re-install rides the re-render driven
  by the target/sink reads in the part, never by a declared target dependency. Teleport and
  PortalSurface both carry a one-line pointer to this paragraph instead of restating it (C2).
- `Teleport` is the declarative spellings of `port`; a no-target resolve DEV-warns (C3).

### L4 — Surface (`PortalSurface`)

- **Owner contract = `OverlayLike { isOpen, isDisabled, modal?, isDisposed? }`** — the seam, with
  JSDoc on the interface. `isDisposed` is a contract member, not a special case: a portal surface
  drops retained rank for a disposed owner (no phantom elevation). Implementations without disposal
  (modal/host families) omit it; their surfaces unmount with the owner, so no phantom exists.
- Retention/rank: rank preserves while the same enrollment closes and its exit animation runs — and
  never for a disposed owner. The liveness probe (z drops 31 → 30) and the **real-owner dispose
  spec** (a real `PopupBond.dispose()` mid-mount) pin both halves (C4/C9).
- Bands, `order`, `z-index`: `order`/`z-index` are ignored without a `band` and DEV-warn (C3,
  `band` validation warns and only shows for real consumers).
- Pointer events: ambient opts out by default; the `children` snippet is documented to say so. The
  opt-in is per band.
- `children` are sink-driven: `{@render children?.({ portal, z })}` into the resolved portal, so the
  content and the boundary always agree on one sink. Snippet re-invocation on z change is an
  intentional, counted cost (anchor-budget gates it).
- Lint attention: `PortalSurface` renders `ActivePortal` directly (a namespaced member would add a
  fragment boundary + an anchor per part — `bench:vs-shadcn` measured it).

### L5 — Integration

- **`Root`** shares a `PortalsBond` (`PortalsContext`) and hosts the ambient portal
  (`ROOT_PORTAL_ID`); it is the app's default registry + fallback sink.
- **`PopupBond` reactivity contract (C4):** every flag gating a guard/effect/derived is `$state`.
  `#disposed` fell behind in 2026-09 (plain field); the repair is one `$state`, the proof is the
  surface's real-owner dispose spec. Dialog/Drawer/Sidebar do not implement disposal — their
  surfaces unmount with the root, so the seam stays optional.
- `PortalHost`'s `id` names the _portal_ it opens, never its wrapper element (the wrapper is named
  by `Root` as `root.l0`); a part addressing its own element passes `elementId`.

### L6 — Docs & contracts

- Portal README (`components/portal/README.md`) = how the pieces move; this note = decisions + gates.
- `docs/api/reviews.json` = the exact-fingerprint ledger of every declaration change; a pass reads
  it before touching anything public. Additive-first (ADR-0011): never regenerate
  `current-baseline.json`, never rewrite frozen fixtures to make a candidate pass.

---

## 4. Surface registry — every public portal member, and why it exists

Consumers are in-tree (this library) or documented downstream intent; a member with no in-tree
consumer is either published API (additive-first) or intentional headroom — never an accident.

| Member (public surface)                                                                                                                                             | Purpose / consumer                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `Portal` (`Portal.Outer`/`Portal.Inner` — instance atoms)                                                                                                           | makes a teleport sink subtree per id; `<Root>` and `PortalHost` build with it                              |
| `Portals` (`<Portals>`)                                                                                                                                             | context-sharer over `PortalsBond`; `factory` accepts a custom bond, `untrack`ed so the build is idempotent |
| `ActivePortal`                                                                                                                                                      | re-shares an ambient portal into a subtree (surface content, host children)                                |
| `Teleport`                                                                                                                                                          | declarative `port(node, target)` attachment for consumer markup                                            |
| `PortalSurface`                                                                                                                                                     | one surface per overlay: bands/order/owner/enrollment/elevation/content                                    |
| `port`                                                                                                                                                              | the re-parent primitive; also re-exported by `attachments/portal` (curried `portal(target)`)               |
| `PortalBond` (experimental)                                                                                                                                         | standalone portal state (`static create`, `share`)                                                         |
| types: `LayerInput`, `LayerName`, `LayerRelation`, `ZIndexInput`, `PortalSurfaceProps`, `PortalSurfaceChildren`, `TeleportProps`, `PortalsProps`, `PortalTarget`, … | the typed surface                                                                                          |
| `PortalsBond.resetOverlayStackForTest`                                                                                                                              | test seam, used by the registry spec only — deliberate, named                                              |
| `PortalBond.boundaryElement`                                                                                                                                        | alias of `sinkElement` for the floating-ui role; canonical spelling is `sinkElement` (C1)                  |
| `PortalBond.waitForSink`                                                                                                                                            | readiness promise; `                                                                                       | undefined` headroom (retained waiter, nothing cancels) — forward-compat |
| `PortalBond.sink`/`sinkReady`                                                                                                                                       | the authoritative sink + readiness boolean; writers are `setSink`/`clearSink`                              |
| `PortalsBond.registerBand`/`band`                                                                                                                                   | named bands from `LAYER_BASE`; elevation spec re-registers deliberately                                    |

---

## 5. Gate map

Gate → the finding classes it enforces (all run in CI):

| Gate                                                       | Classes                                                                           |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `bun run check` (svelte-check)                             | types, props plumbing                                                             |
| `check:api` + `reviews.json`                               | C1 (surface stability), C6 (additive-only, exact-fingerprint review)              |
| `test:unit` — rendered-outcome specs                       | C3 (band warning), C4/C9 (real-owner dispose, liveness), C6                       |
| `layer-arrow-audit.spec.ts`                                | C5                                                                                |
| `family-lane-audit.spec.ts` (content-anchored refs)        | C10, plus the static-lane cost contract                                           |
| `root-identity-audit.spec.ts`                              | C1 (the `root.l0` seed)                                                           |
| `bench:growth` + `growth-coverage.spec.ts`                 | C7 for every family Bond with a child Collection                                  |
| `no-restricted-imports` + `kernel-authoring-audit.spec.ts` | C8 (barrels/seams), authoring-lane reach-ins                                      |
| `sync-props` / props tables                                | C2 (prop documentation completeness)                                              |
| `anchor-budget.spec.ts`, `menu-ssr.spec.ts`                | C2-adjacent: per-part hydration anchors and the literal-vs-dispatch render budget |

---

## 6. Review checklist — D1–D10

A pass over the portal system runs these in order. Each line names its gate; "does the gate exist
and pass?" is the whole check. Anything not on this list, found by the pass, goes through §7.

- **D1 Identity & dedup** — every constant single-sourced; every old name an alias _with reason_;
  ids SSR-deterministic. Gate: root-identity-audit + grep for magic literals.
- **D2 Doc completeness** — folders readme'd, props documented (`sync-props` clean), behavior
  documented at the mechanism, re-port mechanism stated once (this note §3 L3).
- **D3 No silent behavior** — every conditional behavior is active, DEV-warns, or documented.
  Gate: band-warning spec green; grep for bare conditions feeding styles/attrs.
- **D4 Reactivity + reaction tests** — every state gating a guard is `$state`; every guard has a
  test that fails when inert. Gate: real-owner dispose + liveness specs.
- **D5 Dependency arrows** — infra never imports `components/`. Gate: layer-arrow-audit.
- **D6 Surface registry** — the §4 table is current; nothing public unaccounted; vestigial members
  rationalized in place, no removal tickets without an ADR-0011 process.
- **D7 Scale bounds** — every non-Collection O(n) structure states its bound + gate status at the
  structure. Gate: rankOf comment, design-note §3 L1; families with child Collections hit `bench:growth`.
- **D8 Seams over barrels** — internal seams import direct files; no new barrel-value cycles.
  Gate: no-restricted-imports + kernel-authoring-audit + review of new portal imports.
- **D9 Fix validity** — a landed behavioral fix _fires_; its proof is a failing-without-it test,
  not a passing assertion on a reactive probe alone. (F3's dead plain-field guard is the cautionary)
- **D10 Pin stability** — no ref that shifts under doc edits: lane-triage markers are
  content-anchored; `lane-triage.ts` itself carries no `path:line` code refs.

---

## 7. New-finding protocol (the termination mechanism)

A pass that finds something not covered by this note or the checklist:

1. **Encode first, fix second.** Add the missing invariant / checklist line (and any gate it needs)
   to this note in the same change that fixes the code.
2. The spec is monotone: every pass strictly increases spec completeness, so the next pass has
   strictly less to find.
3. Done means: a pass runs D1–D10, every gate is green, and the only findings are trivia.

---

## 8. History & non-goals

Built after four review rounds on the portal system (2026-09): the correction review
(`docs/api/portal-correction-review.md`) and three passes whose findings are catalogued in §1 and
absorbed here on 2026-09-21. This note is **not** a feature proposal, a perf rewrite (R2/F2 stay
documented — an ungatable structure gets its bound, not a fake gate), or a removal plan
(additive-first). Subsequent structural work (e.g. rank published per overlay) starts here, as its
rationale, not as a surprise finding.
