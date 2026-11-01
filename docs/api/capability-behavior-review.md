# Capability behavior review

Moved from `src/lib/capability/models/README.md`.

## Pagination and composing keys

- **Today:** `PaginationBond.pagination.page` and the public `createPagination` model previously
  exposed page 3 after a total shrank to 5 with page size 10, yielding reversed slice bounds.
  The approved correction clamps the exposed page to 1 without rewriting the backing page 3.
  Growing the total restores that requested page. Unknown totals remain unbounded; empty totals
  expose page 1 with `[0, 0)` bounds. No new setter calls or callbacks occur on reads.
- **Input correction:** `typeahead.handleKeydown(event)` now ignores `isComposing` events rather
  than moving focus or preventing IME input. Ordinary printable keys, buffer expiry, and disposal
  retain their behavior; composing keys neither alter nor extend an existing buffer.
- **Tomorrow / additive evolution:** remote totals can become known or shrink through the existing
  live backing; alternate input sources can continue using `search(query)`. No new options,
  required members, or implementer changes are needed. Existing exports and signatures remain.
- **Checks:** unchanged model tests plus regression cases in `state-model-primitives.svelte.spec.ts`
  and `typeahead.svelte.spec.ts`. To roll back these corrections, revert the page-read clamp and
  composing-key guard with their new regression cases; leave the frozen API fixtures untouched.
