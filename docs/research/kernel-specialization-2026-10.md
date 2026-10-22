# Kernel specialization — 2026-10-15

## Scope and outcomes

The Kernel remains the only element/rendering seam. This implements the audit's T0–T5
work-count and structural improvements, not a new family renderer or a universal component.

| Change                | Deterministic evidence                                                                                                                                                                                                             |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Popup predicate gates | Select, Combobox and DropdownMenu highlight changes rebuild exactly two item attribute objects at both 100 and 400 items, previously 100/400. Selection also rebuilds two Select/Combobox items.                                   |
| Stack membership      | Registration and sequential removal perform zero array-scan callbacks at 100/200/400 items before the writable view escapes. Previously registration visited 4,950/19,900/79,800 entries; removal visited 5,150/20,300/80,600.     |
| Dormant variants      | Two handles with dormant `variantProps` share the static attrs object. Live preset routing, local variants, layers and defaults still fall back.                                                                                   |
| Direct snippets       | One fewer SSR anchor than the retained adapter path in an equivalent fixture; identical non-comment markup. Differential browser tests cover live props, node identity, body arguments, target replacement and attachment cleanup. |
| Literal list leaf     | Menu and Combobox marginal anchor budgets decrease from 8 to 5. List/menu SSR snapshots change comments only; classes, ids, ARIA and other element markup are unchanged.                                                           |

Shared-state-dependent theme factories remain tracked: the popup fixture deliberately themes
all ten items from shared highlight state and verifies that all ten update. Predicate checks
can still be O(n); this is not an O(1) interaction claim.

## Compatibility review: today / tomorrow

- **Today:** `Kernel.element`/`Kernel.render`, arbitrary initial tags, component and snippet
  renderers, reactive factories, motion and context contracts remain available. Native tags
  were already fixed at initialization; arbitrary non-`li` tags retain the generic leaf.
  Structural third-party handles retain the old dispatch path.
- **Invariant:** no required members, public union members, props, callback timing or preset
  keys change. The `KernelElement` structural interface and generated publication declarations
  remain unchanged. Existing aliases and frozen consumer fixtures are retained.
- **Today:** consumers can read and mutate `bond.items`, retain a snapshot, and mutate entries
  shared with a later snapshot. Duplicate registration, ordering, z-index gaps, callbacks and
  multi-item teardown retain their behavior.
- **Invariant:** Stack's indexed membership is private and used only until `items` escapes.
  The first read materializes the writable array; thereafter the existing array semantics are
  authoritative, including external mutation. This compatibility path can remain quadratic.
  Reordering still sorts and publishes the full order.
- **Tomorrow:** a theme may add real variants, a renderer may change from snippet to component,
  or a consumer may start using writable Stack snapshots.
- **Evolution:** these pressures use existing live fallback paths, not a new cache-invalidation
  prop or an immutable-view requirement. Native-motion delegation remains unchanged (T6): its
  proposed replacement needs separate evidence of a benefit and lifecycle equivalence. Input
  reconstruction and the unresolved tree-depth residual remain deferred (T7).

## Evidence and limits

New tests live in `src/lib/test/` with colocated specs at their owning seam. Stack additionally
has an explicit growth fixture and collection-ownership detector coverage for indexed and
array-backed storage. The full growth gate passed; Stack fitted k=0.70 on that run. Timing
growth remains empirical, affected by fixed overhead and scheduling. The new Stack baseline
entry was recorded separately; existing exponent and timing budgets were not re-recorded.

The SSR fingerprint update changes only menu bytes/sha (407 to 386 bytes per item), corresponding
to the three removed comments. All other fixture fingerprints are unchanged. The eleven changed
SSR snapshots were also compared after stripping comments: every element string was identical.

Current-source pre-change and candidate SSR bundles were run in six paired rounds, reversing
order after three. Median menu time was 6.035 versus 5.410 µs/item, but unrelated fixtures also
varied substantially: card 11.095 versus 12.270 µs and plain 0.315 versus 0.290 µs. Two additional
complete CPU-pinned pairs were inconsistent on unrelated fixtures too. **These measurements do
not establish a general latency gain or exclude small regressions.** No throughput or retained-heap
improvement is claimed; styled paired timing/settled heap remains follow-up evidence before
making such claims. Historical machine-specific time budgets remain unchanged.

Validation commands:

```sh
bun run check
bun run lint
bunx vitest run
bun run check:api
node scripts/check-consumer.mjs
node scripts/check-consumer.mjs --minimum
bun run bench:growth
bun run bench:ssr -- --no-gate
bun run bench:workloads
bun run test:e2e
```

The consumer rehearsals exercise packed declarations, augmentation, bindings, callback timing,
state identity, SSR, strict hydration and teardown on installed Svelte 5.56.8 and minimum 5.46.4.
Frozen API baselines and compatibility consumers were not rewritten.

Final results: 227 unit/browser spec files and 1,132 tests passed; all five Playwright E2E
tests passed. Check, lint, API, both packed consumer rehearsals, growth and SSR fingerprint
gates passed. SSR was run with `--no-gate`, not as proof of the historical latency budgets.
All seven styled workload scenarios and their mount/hydration, positioning, motion and teardown
assertions passed; those are candidate-only samples, not paired performance evidence.

The AST-only graph refresh completed. Graphify reported partial extraction/parser warnings
for 901 files (mostly Svelte), so the graph is navigation aid, not validation evidence.
