# Perf pass 2026-10 — declaration review

Ten declaration files changed in the 2026-10 performance pass. Each is additive or a compatible
narrowing; no existing member was removed, renamed or made stricter for callers. Every new interface
member is **optional**, so an existing structural implementer still satisfies the interface.
Frozen consumer fixtures and `current-baseline.json` were not edited.

## `RovingBacking.has?(id)` — `capability/models/roving.svelte`

- **Today:** `createRovingFocus({ ids, item })`; `goto(id)` checks `ids().includes(id)`. Unchanged when
  `has` is omitted.
- **Invariant:** `has(id)` must agree with `ids().includes(id)`; it is a fast path, never a filter.
- **Tomorrow:** a windowed collection whose `ids()` is expensive to materialize answers membership
  directly. Remains additive: further optional backing members follow the same pattern.
- **Check:** `src/lib/capability/models/roving.svelte.spec.ts`.

## `FormBond.items` `Map` → `SvelteMap` — `components/form/bond.svelte`

- **Today:** `form.items.get(id)`, `form.fields`. `SvelteMap` extends `Map`, so every read and write
  still type-checks; `fields` now also reacts to a field mounting or unmounting (it did not before).
- **Invariant:** mount order is preserved; `mountField` returns its release.
- **Tomorrow:** a field array (`Field.Each`) adding and removing fields at runtime relies on exactly
  this reactivity.
- **Check:** `src/lib/components/form/bond.svelte.spec.ts`.

## `groupErrorsByPath(errors)` — `validation/source`

- **Today:** `errorsForPath(errors, name)` is kept unchanged. The new export indexes once,
  `Map<normalizedPath, ValidationError[]>`, formatting each error path once instead of per field.
- **Tomorrow:** a server-side error source returning thousands of errors uses the index directly.
- **Check:** `src/lib/components/form/bond.svelte.spec.ts`, `src/lib/validation/validation-core.spec.ts`.

## Lazy surfaces — `overlay/model.svelte`, `overlay/popup/{bond.svelte,profiles,types}`

- **Today:** a closed Popover/Tooltip kept its whole surface subtree mounted and hidden.
  Select/Combobox/DropdownMenu/DatePicker/PopoverDialog are unchanged (eager profiles).
- **Added (all optional):** `PopupProfile.lazy?`, `OverlayLike.isSurfaceMounted?`, and on
  `PopupOverlay`: `isExiting?`, `beginExit?()`, `endExit?()`, `isSurfaceMounted?`. `PopupBond`
  implements them. `PortalSurface` renders content unless its owner reports
  `isSurfaceMounted === false`, so an owner that omits it (Dialog, Drawer, Sidebar, custom) is
  always mounted, as before.
- **Behaviour:** a closed Popover/Tooltip renders no surface content; it stays mounted through the
  exit motion (ended by the built-in driver, or a 300 ms ceiling for a consumer `animate`). A closed
  Tooltip trigger omits `aria-describedby`. SSR output is byte-identical
  (`src/lib/test/prototypes/popup/replacement/ssr-reference.json` unchanged).
- **Tomorrow:** Select opting into lazy items once labels resolve from data — a profile flag flip,
  no new member.
- **Check:** `src/lib/components/popover/popover-lazy.svelte.spec.ts`,
  `src/lib/test/prototypes/popup/replacement/ssr.spec.ts`.

## `TabsBond.items`, `StepperBond.items` `Map` → `SvelteMap`

- **Today:** `stepper.getStep(i)` read a non-reactive `Map`, so content could miss a step registering
  after it; tabs' tab stop likewise. `SvelteMap` extends `Map`; reads/writes are unchanged.
- **Tomorrow:** steps/tabs added at runtime from data.
- **Check:** `src/lib/components/stepper/stepper-parts.svelte.spec.ts`,
  `src/lib/components/tabs/tabs-tab-stop.svelte.spec.ts`.

## `new Toaster({ limit })` — `components/toast/toaster.svelte`

- **Today:** `new Toaster()` — unchanged, unbounded (`limit` defaults to `Infinity`).
- **Behaviour:** past `limit`, `add()` dismisses the oldest toast.
- **Tomorrow:** per-type limits — another optional option.
- **Check:** `src/lib/components/toast/toast-a11y.svelte.spec.ts`.
