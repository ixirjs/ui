# `capability/models`

One file per behaviour model: a `create*` factory, the backing seam it reads state through, and its
types. A family constructs them in its state class and projects their state into `attrs` itself.

## Files

| File                             | Purpose                                                               |
| -------------------------------- | --------------------------------------------------------------------- |
| `selection.svelte.ts`            | `createSelection` — the committed-set algebra, single or multiple.    |
| `disclosure.svelte.ts`           | `createDisclosure` — direct boolean open/close/toggle operations.     |
| `roving.svelte.ts`               | `createRovingFocus` — one highlight over an injected ordered id list. |
| `typeahead.svelte.ts`            | `createTypeahead` — buffered printable-key search over that list.     |
| `input.svelte.ts`                | `createInput` — named text fields over consumer-supplied stores.      |
| `validation.svelte.ts`           | `createValidation` — sync/async errors with out-of-order settling.    |
| `status.svelte.ts`               | `createStatus` — a scoped set of named boolean states.                |
| `sort.svelte.ts`                 | `createSort` — one sorted field cycling asc → desc → unsorted.        |
| `pagination.svelte.ts`           | `createPagination` — page boundaries derived from a coerced backing.  |
| `geometry.svelte.ts`             | `createGeometry` — a named-rect store for measured elements.          |
| `interaction-policies/shared.ts` | Pointer-gesture arithmetic the Scrollable parts drive directly.       |

## Notes

- **A backing is accessors, never a snapshot.** `get`/`set` close over the state class's own
  `$state`, so the model stays reactive and the consumer's `bind:` still works.
- **Models are independent of Bonds and rendering machinery, not universally stateless.**
  Selection, disclosure, input, sort, pagination, and status read consumer-owned state. Roving owns
  its active id unless a controlled backing is supplied; validation owns errors/pending state;
  geometry owns a local rect mirror; typeahead owns its buffer and timer (dispose with `destroy()`).
  Typeahead can read element text/attributes. Interaction helpers measure elements and manage
  pointer capture; parts own rendering and ARIA.
- `createSelection`'s membership index only answers while it still describes the exact array `get()`
  returned; `selection.svelte.spec.ts` pins both halves of that guard, because being wrong there is
  a stale `aria-selected`, not a slow one.

Bulk selection uses temporary membership Sets for default equality, without caching the backing.
Existing duplicates and order survive; custom comparators retain their directional scans. Disclosure
forwards repeated writes and preserves backing access order; notification equality belongs to the owner.

## Behavior review: pagination and composing keys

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
