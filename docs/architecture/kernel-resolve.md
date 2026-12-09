# How a part resolves — the Kernel pipeline

The one document that explains how a part becomes an element. Every fact below already
lives in the code — `src/lib/kernel/kernel.svelte.ts`, `src/lib/kernel/resolve/*`,
`src/lib/kernel/merge.ts` and the perf research notes — this is the assembly, with source
pointers, so the "how does this work" question has one home.

The companion contract is [the API policy](../api/README.md) (what consumers may rely on)
and [AGENTS.md](../../AGENTS.md) (how families are authored). This document is _how the
subsystem works internally_ and _what you may and may not change_.

---

## 1. The seam contract (FROZEN)

The Kernel facade is `Object.freeze({ element, render, context, id, claimId, compose })`
(`Kernel` in `kernel.svelte.ts`; the last four live in `kernel/context.ts`). These six operations, their signatures, their semantics and the
spread/bind contract below **do not change**. Internal resolution may be reorganized or
optimized _behind_ these operations, never through them.

| Operation        | Responsibility                                                                         |
| ---------------- | -------------------------------------------------------------------------------------- |
| `Kernel.element` | Resolve props, preset, classes, attributes and handlers into an element handle.        |
| `Kernel.render`  | Select the compiled leaf for parts that need renderer or motion dispatch.              |
| `Kernel.context` | Share a plain state class through Svelte context.                                      |
| `Kernel.id`      | Derive deterministic part IDs from a root seed.                                        |
| `Kernel.claimId` | Claim/release an owner-scoped ID when duplicate part identities need suffixes.         |
| `Kernel.compose` | Compose consumer-first handlers, skipping the part handler when the event is canceled. |

### The two render modes a part may use

1. **Literal spread** — `<div {...el.attrs}>`. A block, a branch, one hydration anchor
   (the cheapest per part). Use this unless the part has a reason to dispatch.
2. **Bound leaf once** — `const leaf = Kernel.render(el)` declared in the script, then
   `{@render leaf(el, children, arg)}`. The identifier callee compiles to a direct call:
   no snippet block, no branch, no hydration anchor. The inline
   `{@render Kernel.render(el)(…)}` form is a block with an anchor — never write it
   (the `kernel.svelte.ts` module header).

**Dispatch is required only when**:

- real `enter`/`exit` transitions are in play (inline-only Svelte syntax);
- a `base` renderer is named (custom component or snippet);
- the tag is polymorphic (`as` as a thunk);
- a preset themes a retag through `render.as`/`render.base`.

An `animate`-only driver must **not** dispatch — it rides the element's own spread as an
attachment (`createAttachmentKey()` minted once at init; Tree, Collapsible and Popover
overlay are the worked examples). Handing it to `motion` escalates to `HtmlElement`, a
component boundary worth **+2 hydration anchors per part**.

### The Kernel prop vocabulary — owned once

`KERNEL_PROP_NAMES` (`render/kernel-props.ts`) is the single list of props Kernel
interprets; everything else in a config is an element attribute. `part` is the exception
that is both: a string is forwarded as the CSS shadow-parts attribute. `children` is
here because a body is dispatched, never spread. Three lists used to spell the same facts in
three places and drifted, which is why this module exists.

---

## 2. The init/read split — the whole design in one sentence

Every decision is classified as **init-time** (cheap, runs once per part) or **read-time**
(runs inside one tracked memo, on every `.attrs` read). Pushing a decision to init is how
the hot path stays cheap.

**Decided once at init** (`element()`, `resolve/element.svelte.ts`):

- the preset install is read from context once (`getPreset()`);
- **one key scan** of the props answers six facts — did the consumer pass `oninit`, any
  motion key, `variants`, a live `preset`, a `defaults`, a `presetLayer`? (`scanInitKeysProxy` /
  `scanInitKeysPlain` over one `classifyInitKey`, `resolve/element.svelte.ts` — two platform scans: the client
  `props()` proxy's `ownKeys` trap is not free, 7.1% of self time on a broad update when
  walked needlessly — see `consumerAttrs`);
- the **tag** is fixed: consumer `as` → preset `render.as` → part's own → `div`. Fixed
  once means `div`/`h3`/`button`/`li` reach literal leaves, everything else the
  `<svelte:element>` leaf (the `Handle` constructor's `#tag`; `li` is specialized in
  `Kernel.render` without widening `RenderMode`);
- **whether the part animates at all**: motion that no layer yields at init is not wired, so a
  slot that gains motion later is dropped (DEV warns, `warnLateMotion`), never escalated;
- the **render mode**, on the first `Kernel.render(el)`: `mode()` reads the resolved attrs once
  for the lifecycle keys a part's own `attrs` may carry (`onmount` on the drawer surface). It is
  the same memo the first render reads, so it moves that resolve earlier rather than adding one;
- **`oninit` runs** — synchronously, server pre-mount AND again on client hydration, so
  it must be idempotent; its returned cleanup runs client-teardown only
  (the `oninit` block in `element()`);
- the **L4 needsState decision** and the **L1 static classification** (below).

**Recomputed per `.attrs` read** — inside the single `$derived.by(() => this.#resolve())`
memo (the `Handle` constructor): the preset record, the part's layer (and with it the lane),
variants/compounds, class merge, and the final spread.

The stream of init-time assertions is one allocation: the `Handle` instance. Per-closure state was measured at **30% of the SSR CPU
profile** on card-direct (GC), which is why the module-level helpers and caches below were
hoisted.

---

## 3. The lanes

The resolver has four numbered fast-path mechanisms plus a generic branch. The labels
come from the perf notes; this section is where their meaning is defined once.

### L1 — static entry, zero allocation

If the preset entry is **static** — resolved once, not a function call depending on the
Bond — and the record has no `variants`/`compounds` of
its own, then `staticEntry` is true (`element()` in `resolve/element.svelte.ts`). A part with **no**
entry — no preset installed, or none for its key — is static too: `staticRecordFor` hands it
the shared empty `NO_RECORD`, which resolves to exactly what "no record" did. `#resolve()`
can then serve the exact attrs **by reference** from `staticBase` (`getStaticBase`): a
frozen `{ class, ...attrs }` computed once per `(preset record, base class, border)` triple, shared
across every instance of that part. The common part — a card header, a badge — allocates
nothing per resolution and reads no context.

Dormant `variantProps` do not disqualify a static record: with no variant definition there is
nothing to select. Live consumer variants, preset rerouting and non-inert layers still fall
through normally. The state/context eligibility check remains conservative and unchanged.

**A declared `layer` does not disqualify a part.** `#resolve()` calls `spec.layer?.()` inside
the memo, resolves it once, and takes the static lane (`useStatic`) only while it is
**inert** — `undefined`, or a record with no class and no attrs (`isInertLayer`: a preset's
unstyled slot such as the default `card.body`). The family cascade's slot reads
(`layer: () => bond.props.presets?.body`) are unset for every consumer who never themes that
slot, so those parts stay static; because the read is tracked, filling the slot later
re-routes the part to the generic branch on the next resolve, and clearing it routes it back
(`render/layer-lane.svelte.spec.ts`). Declare the layer plainly — the old
`...(slot ? { layer } : {})` init-time spread is redundant and misses a slot set after init.
A layer's `motion` is not part of this decision: it is folded once, at init (§7).

- An own state class merges once per distinct value per instance (`#ownMerged`).
- The part's own attrs are copied onto the static base with `for…in`; on the client their
  symbol keys are copied too, so a symbol-keyed attachment (an `animate` driver) survives. The
  server skips that walk (attachments never render there); a second object spread instead
  measured +10-24% SSR on attr-heavy parts (collapsible, tree, datagrid).
- A consumer class layers on top with one `withConsumerClass` (`classes.ts`).
- The static path is only valid while the consumer hasn't rerouted the preset key and passes no
  `variants`/`defaults`/`presetLayer`; a live `preset` prop falls through to the generic branch
  (`#resolve()`'s `useStatic`).

### L2 — consumer class last

The class merge memo keys on the **stable axis** `[spec.class, ownClass, '$preset']`;
the consumer's class is deliberately _not_ in that array (`mergeClassesWithPreset` in
`classes.ts`, called by `#resolve()` with that array). A broad update rewrites the consumer class every tick; folding it in
made every entry a fresh shape the memo could never hit. `withConsumerClass` layers it on
top, uncached, at the one `cn()` cost shadcn's call site pays.

One exception: a consumer class that itself carries a `$preset` sentinel (Select.Trigger
forwarding its class-with-placeholder to DropdownMenu.Trigger) must fall back to the
one-call `mergeClassesWithPreset` so the placeholder is substituted by the same merge
(`containsPlaceholder` in `classes.ts`, checked in `#resolve()`).

### L4 — lazy context handle

`spec.state` may be a **context handle** (what `Kernel.context()` returns) instead of the
Bond, branded with a private `Symbol` (`KERNEL_CONTEXT`, `context.ts`).
`resolveState` only calls `.get()` when something will actually read the Bond —
a function-form preset entry, a declared layer (even one that is unset at init: a slot filled
later may be a function layer that reads the Bond), `variantProps`, preset variants/compounds, a
consumer `variants`/`preset` prop, or `oninit` (`needsState` in `element()`).
A part whose only use of the Bond was `state: XContext.get()` can pass the handle itself
and make **zero context reads** (`resolveState`).

### L6 — module-level caches

`staticBaseCache` (`resolve/element.svelte.ts`, "Module-level caches (L6)") — WeakMap keyed on the preset **record's
identity** (the shipped `defaultPreset` factory returns reference-stable records), then on
`spec.class`; a function entry yielding a fresh record each call simply misses and
allocates, as before. `userBaseCache` — `[spec.class, '$preset']`
shared per call-site string, bounded at 512 so a pathological caller minting fresh classes
can't grow it forever.

### The generic branch

Taken when the static preconditions fail: preset `variants`/`compounds`, a part `layer` that
currently yields something to apply, consumer `variants`/`defaults`/`presetLayer`,
a live `preset` prop, a function-form preset entry that genuinely needs the Bond. `#resolve()`
resolves the record, unwraps a tagged consumer `variants` definition once
(`unwrapLocalVariants`, shared by the resolve and the consumed-key scan), merges variants
(`mergeVariants` in `variants.ts`, with `variantProps()` passed as a lookup layer ahead of the
consumer's props — never spread together with the rest-props proxy), resolves the consumer's
`presetLayer` over the part's layer (`resolvePresetLayer`, `consumerLayerOf`), merges the classes
(L2), and builds the attribute object inline, key by key: `defaults`, preset attrs, variant attrs
(`variantAttributes`), layer attrs, consumer-layer attrs, own attrs — each `Object.assign` guarded,
since `{...undefined}` is still an object-shape transition V8 has to walk.

Classified **static-means-cheap, generic-means-justified**: a part moving from the static
lane to the generic lane is a real cost change, invisible in rendered output — see
§10 (the perf contract) and the lane audit.

**The generic branch's deliberate majority.** Two causes, each with a design reason, make up
every generic-lane part in the shipped library today (with the shipped `defaultPreset`):

- **A record with a `variant` dimension** — `button`, `alert`, `badge`, `toast`. Resolving the
  shipped styling API is reactive by design: the variant merge re-reads the selectors. That is
  the price of the API, not an accident.
- **A layer that always yields** — a thunk that builds a state-dependent layer object every
  resolve (the stepper step indicator/separator; the `Tabs.Tab` header only while it is active,
  disabled or themed — an unthemed, inactive, enabled tab yields no layer and stays static). The family preset-layer
  cascade itself (`Tabs.Content` → `bond.props.presets?.content`, `Dialog.Body`, `Tree.Header`)
  is **not** a cause: an unset slot is inert and keeps the static lane (L1); only a consumer who
  fills the slot pays the generic branch, for that part.

`variantProps` maps Bond state to effective selectors when variants exist; its presence alone
does not justify the generic lane.

The shared `input/shared.ts` control seam rounds the list out (a per-control
parameterization). Every one of them is named in the lane audit —
`src/lib/test/contracts/lane-triage.ts` — and a new generic-lane part is a test failure until it
earns an entry there. The audit is static: it counts a `layer` as a cause only when the thunk is
not a plain optional-slot read (`isSlotRead` in `family-lane-audit.spec.ts`), and whether a
consumer fills a slot is a runtime fact it does not see.

---

## 4. The invariants — the cannot list

Each maps to a measured regression in the perf notes. Violating one is a working bug with
better tests.

- **Never spread a rest-props proxy into a new object inside a `$derived`.** Hand rest
  props to a helper as `() => restProps` so it is read inside the tracked boundary.
- **Never trust the class memo on array reference.** `sameClass` (`classes.ts`)
  verifies element-wise, so a caller that mutates a reference-stable array in place still
  misses. The `===` head is the common case: a shipped preset record is frozen once at
  module scope, so its class array settles in one pointer compare.
- **Key the memo on `userClass[0]`, never a joined string.** Measured on this box:
  `Map.get` costs **4.6 ns** for an interned module literal but **128.5 ns** for a freshly
  joined rope (no cached hash, must flatten and hash before the probe) — against ~198 ns
  for the entire merge it would replace (`classes.ts`). A value-keyed string memo
  reproduces twMerge's own LRU cost one frame higher and measures as a wash.
- **A stored class array's last element must be `$preset`.** The `hasConsumerTail` guard
  (`classes.ts`) refuses to store an array carrying a consumer tail — a fresh shape
  almost every call that would fill the bucket with one-shot junk scanned forever.
- **Storable means string / undefined / flat string array.** Anything else — nested
  arrays, clsx's object form, class functions (a live Bond read) — recomputes forever
  (`classes.ts`). Buckets are capped: 512 keys, 8 per bucket, and the bucket cap is the
  load-bearing one — a fixed first class with a computed tail would otherwise grow one
  bucket without bound (`classes.ts`).
- **Handlers compose consumer-first, part skipped on `defaultPrevented`.** One composed
  closure checks `isDefaultPrevented(args[0])`; never re-invoke a merged handler by hand
  (`merge.ts`). A part's own handler MUST also gate on `defaultPrevented`, for a
  consumer who prevents from their own listener and passes no prop.
- **`untrack` only for one-shot snapshots** — the root's `factory`, a part's `id` prop,
  mount-time reads. **Never untrack a Bond read in an `attrs` thunk** — it freezes the
  attribute (the `aria-disabled` bug class).
- **`oninit` fires server pre-mount AND client hydration** — keep it idempotent; the
  returned cleanup runs client-teardown only. Don't install a competing lifecycle owner.
- **Nothing read from a dispatch block may depend on Bond state**, however well gated —
  a child registering at mount is a write during effect flush, and a block effect re-runs
  eagerly on it (the accordion 1206-renders-per-item defect).
- **The `$preset` sentinel has two lives.** Inside a `class` array it positions the
  preset classes (last occurrence controls placement, earlier ones are stripped,
  `classes.ts`, `mergeClassesWithPreset`). As a _consumer_ class value it means "this is a
  class-with-placeholder being forwarded" and forces the one-call merge (§3, L2).

---

## 5. The cascade — one order, owned by `#resolve()`

`class` first, then the preset's, the variant's, the layer's, the part's own, then the
consumer's props (the tail of `#resolve()`):

```
defaults → preset attrs → variant attrs → layer attrs → part's own → consumer props
```

"layer" is two layers in order: the part's family layer (`spec.layer`), then the consumer's
`presetLayer` on top, so the consumer wins a conflict. The consumer layer is skipped when it is the
same object the part already passes as its own `spec.layer`. A part that hands its props to another
component merges both into one prop with `layerOver` (`components/internal/preset-layer.ts`).

- **`defaults` have the LOWEST precedence** — they are author-supplied attributes the
  preset, the variant, the layer, the part's own attrs and the consumer's props all beat.
  That is what makes `type="button"` a default a consumer can replace, not an override
  (`#resolve()`).
- **Variant selector keys are consumed, not emitted.** `variant="primary"` picks a class
  and must not also render the attribute. `variantSelectorKeys` (`variants.ts`)
  computes the consumed set (cached on the variants map reference, not the record —
  records get rebuilt by entry factories, maps survive), and `consumerAttrs` strips those
  keys from the consumer layer only.
- The class axis: `[base, ownClass, '$preset']` then consumer class last (§3, L2).

The `base`/`as`/preset render cascade is separate and structural: `defaults → preset →
variants → restProps`, last wins, evaluated once at init into a fixed tag and renderer.

---

## 6. Attribute merge table

`mergeSpreadProps` (`merge.ts`) merges the part's resolved object with the consumer's
props. Per-key semantics:

| Key                                                                                                       | Rule                                                                                                             | Where                            |
| --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `id`                                                                                                      | Consumer's own id wins outright and silently; the generated one is the fallback, not a claim worth reporting.    | `mergeId`, `merge.ts`            |
| `class`                                                                                                   | `cn` merge — both strings survive.                                                                               | `mergeClass`, `merge.ts`         |
| `style`                                                                                                   | Parse and re-serialize merged (later properties win); a non-parseable side falls back to the later value.        | `mergeStyle`, `merge.ts`         |
| `disabled`/`inert`/`hidden`                                                                               | Present-means-true: true wins.                                                                                   | `mergeTrueWins`, `merge.ts`      |
| `role`                                                                                                    | Exclusive: absent or equal sides resolve silently, a real conflict warns, later wins.                            | `mergeExclusive`, `merge.ts`     |
| `aria-*` token lists (`aria-controls`, `aria-describedby`, `aria-flowto`, `aria-labelledby`, `aria-owns`) | Token-deduplicating union — a part's and a consumer's references both survive.                                   | `mergeTokenList`, `merge.ts`     |
| `data-*` / other `aria-*`                                                                                 | Warn on conflict (DEV), later value wins.                                                                        | `mergeAria`, `merge.ts`          |
| `on*` handlers                                                                                            | Composed consumer-first; part skipped on `defaultPrevented`.                                                     | `composeHandlers`, `merge.ts`    |
| Symbol attachments                                                                                        | Both run (part-then-consumer at attach, cleanup in reverse); composition of two `on*` symbols composes handlers. | `composeAttachments`, `merge.ts` |

Two by-reference safety rules: an empty layer merges to its base **by reference** (the
shared frozen `EMPTY` short-circuits `isEmptyProps`), and `mergeSpreadProps` hands `base`
back when the consumer layer is empty — safe only in this direction, because `next` still
needs `mergeAttributeValue` transforms even with no prior (`mergeSpreadProps`).
Callers must never mutate a merged result.

---

## 7. Motion — layers, fallbacks, escalation rules

**Cascade, lowest first, merged per phase** (`motionLayers` in `element()`, folded by
`resolveMotionLayers` in `motion.ts`):

```
preset → instance layer → part's own → consumer's          (supplied layers)
defaults / defaultMotion                                   (fallback only)
```

`defaults` is a fallback, not a layer: it applies only when none of the upper layers
supplies motion. `null` disables (turns a preset-declared phase off). The empty result is
the shared frozen `EMPTY_RESOLVED_MOTION` (`motion.ts`) — a fresh object per part
would be pure allocation.

**Phase resolution** (`motion.ts`): `extractMotion` reads nested `motion` first,
falling back to legacy flat phase props when a phase is undefined; `mergeMotionConfig`
carries `null` disable sentinels correctly (a `null` base poisons every phase with
`null`).

**Escalation rules** — the `renderMode` ladder (`render-mode.ts`), ordered
cheapest-first, escalating only on a positive signal:

```
div / heading / button        literal leaves — no component boundary, no extra anchors
divLocal / dynamicLocal       enter/exit transitions, local scope
divGlobal / dynamicGlobal     enter/exit transitions, global (the default)
element                        HtmlElement — animate-only driver, or a renderer
                               lifecycle attribute (onmount/ondestroy/onintroend/
                               onexitend, or a global marker)
renderer                       custom component/snippet renderer named by `base`
```

Why `animate`-only escalates: it needs `HtmlElement`'s `$effect`s (the driver rune), so
it cannot ride a literal leaf. `oninit` does NOT escalate — it is work that happens at
init, and Kernel runs it there (`render-mode.ts`). The mode is chosen once, from the motion
present at init: a transition that appears later does **not** escalate, it is dropped, and a
layer that gains motion after init warns in DEV (`warnLateMotion` in `resolve/element.svelte.ts`).

**Preset-declared transitions land on a leaf (no escalation).** A transition the _preset_
record declares reaches the same transition leaves as a consumer-supplied one: `Kernel.element`
reads the record's `motion` at init as `presetMotion` (in `element()`) and pre-builds
the motion options, so the part takes `divGlobal`/`dynamicGlobal`.
This was the plan's "preset-motion escalation" work item — verified closed: the anchor budget
pins a preset-declared transition at 3 anchors per unit, the leaf, where an `HtmlElement`
escalation would cost 4 (`test/contracts/anchor-budget.spec.ts`, `arm: 'preset'`), and
`motion-ownership.svelte.spec.ts` pins that the rune is constructed. The old
`declaresTransition` gate (`resolve/motion.ts`) survived only as the vestigial
`element.svelte.ts` gate and was retired with that file.

**Persistent elements:** a part that stays mounted for the component's lifetime (overlay
surfaces) must not resolve an `exit` — Svelte runs an out-transition only when a node is
removed, so it would be dead. Kernel warns in DEV (`warnUnreachableTransition` in
`kernel.svelte.ts`); `persistent: true` in the spec is the declaration.

---

## 8. The anonymous fast paths inside a resolution

Three helpers hide the sharpest measured edges:

- `consumerAttrs` — ONE `Reflect.ownKeys` (strings and
  symbols in one pass, same order) rather than `for…in` plus `Object.getOwnPropertySymbols`:
  both walk a props PROXY whose ownKeys trap is not free (7.1% of self time on a broad
  update; this function was 20%). The server's `rest_props` is a plain object with no
  symbols, so a bare `for…in` runs there with no key array at all.
- The static lane's early return (`#resolve()`) — with no own attrs and no consumer class it
  hands `staticBase` back **by reference**, and `mergeSpreadProps` returns its base by reference
  when `consumerAttrs` hands it the shared `EMPTY`.

---

## 9. Identity — Kernel.id / Kernel.claimId

One formula: `${part}-${seed}`, the seed being the root's `$props.id()` or a family
`value` (`id` in `kernel/context.ts`). Ids are SSR-deterministic and survive hydration.
A part a consumer may render twice claims its id with `Kernel.claimId(owner, seed, part)`
(`claimId` in `kernel/context.ts`): the first instance keeps the canonical id (every cross-part
reference already points at it), later ones take the lowest free suffix, released on
teardown — so a part inside an `{#if}` reclaims its own id instead of drifting on every
toggle. Deterministic across SSR and hydration because both passes initialize in document
order and the server has no teardown. See CONTEXT.md's "Identity vocabulary" table for
seed vs element id vs preset key.

---

## 10. Measured costs — the numbers, in one place

The decisions above exist because of these measurements. Cite this table rather than
re-deriving them from the perf notes; each row's source is the comment where the number
was captured.

| Cost                                                      | Number                                                                     | Context / source                                                                                     |
| --------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Props-proxy `ownKeys` trap                                | 7.1% of self time on a broad update                                        | `consumerAttrs` (§2, §8)                                                                             |
| `consumerAttrs` itself                                    | 20% of a change touching only `class`                                      | `consumerAttrs`                                                                                      |
| `Map.get`, interned module literal vs freshly joined rope | **4.6 ns vs 128.5 ns**                                                     | `classes.ts`; the whole merge ≈ 198 ns                                                               |
| Class merging (un-cached lane)                            | 8.0% of datagrid SSR self time vs 1.4% on card                             | `classes.ts` — a grid pays it rows × cells                                                           |
| Default border merged outside the memo                    | 8% self time, largest our-side frame on card SSR                           | `classes.ts`                                                                                         |
| Per-closure allocation (before L6 hoisting)               | GC 30% of the SSR CPU profile on card-direct                               | `resolve/element.svelte.ts`, "Module-level caches (L6)"                                              |
| `{@const}` plain-attr leaf                                | **−9.4%** on a card mount, n=800, nine interleaved rounds                  | `element-branches.svelte` — four accessors cost four signals; one `{@const}` compiles to one derived |
| Flattened variant base class                              | **+225%** button SSR was the un-flattened cost; flattened restores         | `variants.ts`                                                                                        |
| Splitting `#resolve`'s cheap/expensive halves             | Measured WORSE: card broad 8.3 → 9.2 µs, card-direct 4.9 → 8.5, mount +1.5 | comment above `#resolve()` — a broad update changes `class`, so the expensive half re-runs anyway    |
| Inline `{@render Kernel.render(el)(…)}`                   | A snippet block with a hydration anchor; identifier form is a direct call  | the `kernel.svelte.ts` module header                                                                 |
| Literal `<h3>` vs `<svelte:element this={'h3'}>`          | 1 anchor vs 3                                                              | `render-mode.ts`                                                                                     |
| Symbol attachment on `motion` instead of a spread         | +2 hydration anchors per part (HtmlElement boundary)                       | the `kernel.svelte.ts` module header, Collapsible/Tree comments                                      |

---

## 11. Changing this subsystem — the perf contract

The hard rule for ANY change that touches the Kernel or its resolver:

1. **The seam is frozen.** `Kernel.element/render/context/id/claimId/compose` signatures,
   semantics and the spread/bind contract do not change (§1).
2. **Same-or-better on the gates.** Every change ships Before → Change → After on the
   family-level gates: `bench:ssr` (µs/bytes/anchors per layer), `bench:growth` (per-child
   mount shapes; `k ≈ 2` means every child reads an owner-wide getter),
   `bench:row` where datagrid is touched, and the per-family anchor budgets in
   `anchor-budget.spec.ts`. A commit that makes a gate worse **does not land**.
3. **Neutral-or-better is proven, not assumed.** Flat-file moves and dead-code removal
   prove neutrality by construction (byte-identical resolved output, fingerprints equal);
   anything touching the resolution path re-runs `bench:ssr` and `resolve-count.svelte.spec.ts`.
4. **Falling off a fast path is deliberate.** Moving a part from the static lane (L1) to
   the generic branch is a real cost change, invisible in rendered output. The family lane
   audit (contract spec + triage table) makes it a CI-visible, justified change (§3, and
   the `family-lane-audit` spec).
5. **Name the lanes.** Use the terms defined in §3 ("the static lane", "the generic
   branch", "L2 consumer-class-last") instead of re-explaining the machinery.
