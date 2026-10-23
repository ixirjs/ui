# Deferred content and `eager` — review

Date: 2026-10-22. Families: Dialog (and PopoverDialog, which reuses `Dialog.Content`), Drawer,
Collapsible, Tree. Popover.Content already followed the same rule.

## The behaviour change (approved breaking exception)

Content inside a closed `Dialog.Content`, `Drawer.Content`, `Collapsible.Body` or `Tree.Body` is
now built on its **first open** and then kept, instead of at mount. The part's own element still
renders where it did (Collapsible's region and Tree's group, which their headers name); only its
children wait. Overlay content ids are announced at mount, as before.

Approved by the maintainer on 2026-10-22, weighed against ADR 0011's additive-first rule: default-on
is what delivers the gain (a closed Dialog mounted 1696 → 296 µs, Drawer 1925 → 388 µs, a closed
tree node with five children 844 → 164 µs, Collapsible 159 → 110 µs, vitest dev harness), and an
opt-in default reaches only consumers who know to ask.

**Affected consumers** — a closed instance whose content is reached before its first open:

- `bind:this`, `onMount` or an `$effect` inside the content: it runs on first open, not at mount.
- `TreeBond.items` / `hasChildren` of a closed node: empty/false until it first opens.
- Server HTML: closed Collapsible and Tree content is absent (search indexing, find-in-page).
  Dialog/Drawer server output is unchanged — a closed portal surface rendered nothing before.

**Migration:** add `eager` to the part. That restores mount-time construction exactly.

**Rollback:** default `eager` to `true` in the four parts; no consumer change is needed.

## Today / tomorrow card — `eager?: boolean`

1. **Today:** `<Collapsible.Body eager>` builds the content at mount while closed; omitted,
   `undefined` or `false`, it is built on first open. Content, once built, is kept either way.
2. **Invariant:** read once at init (like `id`); a later change has no effect. Not an element
   attribute: each part takes it out of the props before they reach the element. Fusion
   (`ixir()`) refuses a `Tree.Body` that sets it, so the shipped part reads it.
3. **Tomorrow:** a "rebuild on every open" (unmount on close) mode.
4. **Evolution:** additive as a separate prop or a widened value (`eager | 'unmount'`-style
   union on a new prop); the boolean's meaning stays. **Collision:** `eager` is not an HTML
   attribute and no shipped preset or variant reads a consumer `eager`; a custom preset that did
   would now also see the part act on it.
5. **Check:** the dialog/drawer `*-deferred` specs, `collapsible-motion` and `tree-motion` specs
   (eager builds while closed); `ixir.spec.ts` (fusion refuses an eager body).

## Fixes in the same pass

- Drawer: the first close of content built on its first open snapped shut (the motion driver's
  "settled" flag was only set on the closed-at-mount path). Now set on both.
- Dialog: the content id was computed twice (gate and surface); an `id` changed while closed split
  them. The surface now takes the id the gate announced.
