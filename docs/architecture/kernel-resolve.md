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
(`kernel.svelte.ts:998`). These six operations, their signatures, their semantics and the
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
   (`kernel.svelte.ts:25-29`).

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

`KERNEL_PROP_NAMES` (`render/kernel-props.ts:21`) is the single list of props Kernel
interprets; everything else in a config is an element attribute. `part` is the exception
that is both: a string is forwarded as the CSS shadow-parts attribute. `children` is
here because a body is dispatched, never spread. `PRESENTATION_PROP_NAMES` and
`MOTION_PROP_NAMES` (`render/kernel-props.ts:45,61`) split the same vocabulary by what
they gate; three lists used to spell the same facts in three places and drifted, which is
why this module exists.

---

## 2. The init/read split — the whole design in one sentence

Every decision is classified as **init-time** (cheap, runs once per part) or **read-time**
(runs inside one tracked memo, on every `.attrs` read). Pushing a decision to init is how
the hot path stays cheap.

**Decided once at init** (`element()`, `kernel.svelte.ts:362`):

- the preset install is read from context once (`getPreset()`);
- **one key scan** of the props answers five facts — did the consumer pass `oninit`, any
  motion key, `variants`, a live `preset`, a `defaults`? (`scanInitKeysProxy` /
  `scanInitKeysPlain`, `kernel.svelte.ts:311,336` — two platform scans: the client
  `props()` proxy's `ownKeys` trap is not free, 7.1% of self time on a broad update when
  walked needlessly, `kernel.svelte.ts:178-181`);
- the **tag** is fixed: consumer `as` → preset `render.as` → part's own → `div`. Fixed
  once means `div`/`h3`/`button` reach literal leaves, everything else the
  `<svelte:element>` leaf (`kernel.svelte.ts:621-627`);
- **`oninit` runs** — synchronously, server pre-mount AND again on client hydration, so
  it must be idempotent; its returned cleanup runs client-teardown only
  (`kernel.svelte.ts:456-462`);
- the **L4 needsState decision** and the **L1 static classification** (below).

**Recomputed per `.attrs` read** — inside the single `$derived.by(() => this.#resolve())`
memo (`kernel.svelte.ts:633-638`): the preset record, variants/compounds, class merge,
layer, and the final spread.

The stream of init-time assertions is one allocation: the `Handle` instance
(`kernel.svelte.ts:535-549`). Per-closure state was measured at **30% of the SSR CPU
profile** on card-direct (GC), which is why the module-level helpers and caches below were
hoisted.

---

## 3. The lanes

The resolver has four numbered fast-path mechanisms plus a generic branch. The labels
come from the perf notes; this section is where their meaning is defined once.

### L1 — static entry, zero allocation

If the preset entry is **static** — resolved once, not a function call depending on the
Bond — and the part declares no `layer`, no `variantProps`, and the record has no
`variants`/`compounds` of its own, then `staticEntry` is true (`kernel.svelte.ts:434-439`)
and `#resolve()` can serve the exact attrs **by reference** from `staticBase`
(`getStaticBase`, `kernel.svelte.ts:254-269`): a frozen `{ class, ...attrs }` computed
once per `(preset record, base class)` pair, shared across every instance of that part.
The common part — a card header, a badge — allocates nothing per resolution and
reads no context.

- An own state class merges once per distinct value per instance (`#ownMerged`,
  `kernel.svelte.ts:650-661`).
- A consumer class layers on top with one `withConsumerClass` (`classes.ts:212`).
- The static path is only valid while the consumer hasn't rerouted the preset key; a live
  `preset` prop falls through to the generic branch (`kernel.svelte.ts:678`).

### L2 — consumer class last

The class merge memo keys on the **stable axis** `[spec.class, ownClass, '$preset']`;
the consumer's class is deliberately _not_ in that array (`mergePresetClasses`,
`classes.ts:198`). A broad update rewrites the consumer class every tick; folding it in
made every entry a fresh shape the memo could never hit. `withConsumerClass` layers it on
top, uncached, at the one `cn()` cost shadcn's call site pays.

One exception: a consumer class that itself carries a `$preset` sentinel (Select.Trigger
forwarding its class-with-placeholder to DropdownMenu.Trigger) must fall back to the
one-call `mergeClassesWithPreset` so the placeholder is substituted by the same merge
(`classes.ts:185-189`, `kernel.svelte.ts:769-782`).

### L4 — lazy context handle

`spec.state` may be a **context handle** (what `Kernel.context()` returns) instead of the
Bond, branded with a private `Symbol` (`KERNEL_CONTEXT`, `kernel.svelte.ts:154`).
`resolveState` only calls `.get()` when something will actually read the Bond —
a function-form preset entry, a layer, `variantProps`, preset variants/compounds, a
consumer `variants`/`preset` prop, or `oninit` (`needsState`, `kernel.svelte.ts:412-421`).
A part whose only use of the Bond was `state: XContext.get()` can pass the handle itself
and make **zero context reads** (`kernel.svelte.ts:159-168`).

### L6 — module-level caches

`staticBaseCache` (`kernel.svelte.ts:236`) — WeakMap keyed on the preset **record's
identity** (the shipped `defaultPreset` factory returns reference-stable records), then on
`spec.class`; a function entry yielding a fresh record each call simply misses and
allocates, as before. `userBaseCache` (`kernel.svelte.ts:244`) — `[spec.class, '$preset']`
shared per call-site string, bounded at 512 so a pathological caller minting fresh classes
can't grow it forever.

### The generic branch

Taken when the static preconditions fail: preset `variants`/`compounds`, a part `layer`,
`variantProps`, consumer `variants`/`defaults`, a live `preset` prop, a function-form
preset entry that genuinely needs the Bond. `#resolve()` (`kernel.svelte.ts:668-810`)
resolves the record, merges variants (`mergeVariants`, `variants.ts:379`), folds the
layers (`foldPresentationAttrs`, `fold.ts:46`) and builds the object key by key — five
`Object.assign`s would each be an object-shape transition V8 has to walk even when
`undefined`.

Classified **static-means-cheap, generic-means-justified**: a part moving from the static
lane to the generic lane is a real cost change, invisible in rendered output — see
§10 (the perf contract) and the lane audit.

**The generic branch's deliberate majority.** Three causes, each with a design reason, make up
every generic-lane part in the shipped library today:

- **A record with a `variant` dimension** — `button`, `alert`, `badge`, `toast`. Resolving the
  shipped styling API is reactive by design: the variant merge re-reads the selectors. That is
  the price of the API, not an accident.
- **A part `layer`** — the family preset-layer cascade by which a root hands a sub-surface slot
  (`Tabs.Content` → `bond.props.presets?.content`, `Dialog.Body`, `Tree.Header`, the overlay
  families' `bond.name`-selected modules). The layer thunk reads family state from the Bond, so
  the static lane cannot serve it by reference — this is the single largest cause, and it is the
  design that makes the per-family slot theming work.
- **`variantProps`** — Bond state mapped to effective variant values
  (`variantProps: () => bondProps`). Same reactive-variant reason as the record-carried
  dimension, driven from the Bond instead of the record.

The infra surfaces (`portal-host`, `portal-surface`) and the shared `input/shared.ts` control
seam round the list out (no preset slot of their own; a layer arriving with the outer part's prop
packet, or a per-control parameterization). Every one of them is named in the lane audit —
`src/lib/test/contracts/lane-triage.ts` — and a new generic-lane part is a test failure until it
earns an entry there.

---

## 4. The invariants — the cannot list

Each maps to a measured regression in the perf notes. Violating one is a working bug with
better tests.

- **Never spread a rest-props proxy into a new object inside a `$derived`.** Hand rest
  props to a helper as `() => restProps` so it is read inside the tracked boundary.
- **Never trust the class memo on array reference.** `sameClass` (`classes.ts:77`)
  verifies element-wise, so a caller that mutates a reference-stable array in place still
  misses. The `===` head is the common case: a shipped preset record is frozen once at
  module scope, so its class array settles in one pointer compare.
- **Key the memo on `userClass[0]`, never a joined string.** Measured on this box:
  `Map.get` costs **4.6 ns** for an interned module literal but **128.5 ns** for a freshly
  joined rope (no cached hash, must flatten and hash before the probe) — against ~198 ns
  for the entire merge it would replace (`classes.ts:25-35`). A value-keyed string memo
  reproduces twMerge's own LRU cost one frame higher and measures as a wash.
- **A stored class array's last element must be `$preset`.** The `hasConsumerTail` guard
  (`classes.ts:145`) refuses to store an array carrying a consumer tail — a fresh shape
  almost every call that would fill the bucket with one-shot junk scanned forever.
- **Storable means string / undefined / flat string array.** Anything else — nested
  arrays, clsx's object form, class functions (a live Bond read) — recomputes forever
  (`classes.ts:65`). Buckets are capped: 512 keys, 8 per bucket, and the bucket cap is the
  load-bearing one — a fixed first class with a computed tail would otherwise grow one
  bucket without bound (`classes.ts:160-162`).
- **Handlers compose consumer-first, part skipped on `defaultPrevented`.** One composed
  closure checks `isDefaultPrevented(args[0])`; never re-invoke a merged handler by hand
  (`merge.ts:135-147`). A part's own handler MUST also gate on `defaultPrevented`, for a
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
  `classes.ts:4,92-104`). As a _consumer_ class value it means "this is a
  class-with-placeholder being forwarded" and forces the one-call merge (§3, L2).

---

## 5. The cascade — one order, owned by `#resolve()`

`class` first, then the preset's, the variant's, the layer's, the part's own, then the
consumer's props (`kernel.svelte.ts:793-809`):

```
defaults → preset attrs → variant attrs → layer attrs → part's own → consumer props
```

- **`defaults` have the LOWEST precedence** — they are author-supplied attributes the
  preset, the variant, the layer, the part's own attrs and the consumer's props all beat.
  That is what makes `type="button"` a default a consumer can replace, not an override
  (`kernel.svelte.ts:794-797`).
- **Variant selector keys are consumed, not emitted.** `variant="primary"` picks a class
  and must not also render the attribute. `variantSelectorKeys` (`variants.ts:309`)
  computes the consumed set (cached on the variants map reference, not the record —
  records get rebuilt by entry factories, maps survive), and the fold strips those keys
  from the consumer layer only (`fold.ts:88`).
- The class axis: `[base, ownClass, '$preset']` then consumer class last (§3, L2).

The `base`/`as`/preset render cascade is separate and structural: `defaults → preset →
variants → restProps`, last wins, evaluated once at init into a fixed tag and renderer.

---

## 6. Attribute merge table

`mergeSpreadProps` (`merge.ts:73`) merges the part's resolved object with the consumer's
props. Per-key semantics:

| Key                                                                                                       | Rule                                                                                                             | Where                                |
| --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `id`                                                                                                      | Consumer's own id wins outright and silently; the generated one is the fallback, not a claim worth reporting.    | `mergeId`, `merge.ts:203`            |
| `class`                                                                                                   | `cn` merge — both strings survive.                                                                               | `mergeClass`, `merge.ts:218`         |
| `style`                                                                                                   | Parse and re-serialize merged (later properties win); a non-parseable side falls back to the later value.        | `mergeStyle`, `merge.ts:224`         |
| `disabled`/`inert`/`hidden`                                                                               | Present-means-true: true wins.                                                                                   | `mergeTrueWins`, `merge.ts:237`      |
| `role`                                                                                                    | Exclusive: absent or equal sides resolve silently, a real conflict warns, later wins.                            | `merge.ts:173-201`                   |
| `aria-*` token lists (`aria-controls`, `aria-describedby`, `aria-flowto`, `aria-labelledby`, `aria-owns`) | Token-deduplicating union — a part's and a consumer's references both survive.                                   | `mergeTokenList`, `merge.ts:243-269` |
| `data-*` / other `aria-*`                                                                                 | Warn on conflict (DEV), later value wins.                                                                        | `merge.ts:250-261`                   |
| `on*` handlers                                                                                            | Composed consumer-first; part skipped on `defaultPrevented`.                                                     | `merge.ts:109,135`                   |
| Symbol attachments                                                                                        | Both run (part-then-consumer at attach, cleanup in reverse); composition of two `on*` symbols composes handlers. | `composeAttachments`, `merge.ts:149` |

Two by-reference safety rules: an empty layer merges to its base **by reference** (the
shared frozen `EMPTY` short-circuits `isEmptyProps`), and `mergeSpreadProps` hands `base`
back when the consumer layer is empty — safe only in this direction, because `next` still
needs `mergeAttributeValue` transforms even with no prior (`merge.ts:80-99`).
Callers must never mutate a merged result.

---

## 7. Motion — layers, fallbacks, escalation rules

**Cascade, lowest first, merged per phase** (`foldMotion`, `fold.ts:115`;
`kernel.svelte.ts:488-517`):

```
preset → instance layer → part's own → consumer's          (supplied layers)
defaults / defaultMotion                                   (fallback only)
```

`defaults` is a fallback, not a layer: it applies only when none of the upper layers
supplies motion. `null` disables (turns a preset-declared phase off). The empty result is
the shared frozen `EMPTY_RESOLVED_MOTION` (`motion.ts:116`) — a fresh object per part
would be pure allocation.

**Phase resolution** (`motion.ts:57-113`): `extractMotion` reads nested `motion` first,
falling back to legacy flat phase props when a phase is undefined; `mergeMotionConfig`
carries `null` disable sentinels correctly (a `null` base poisons every phase with
`null`).

**Escalation rules** — the `renderMode` ladder (`render-mode.ts:114-145`), ordered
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
init, and Kernel runs it there (`render-mode.ts:19-22`). `canLeafTransition` is false
when the part declared no motion at init — a transition that appears later escalates
instead, which is the path such a part already took.

**Preset-declared transitions land on a leaf (no escalation).** A transition the _preset_
record declares reaches the same transition leaves as a consumer-supplied one: `Kernel.element`
reads the record's `motion` at init as `presetMotion` (`kernel.svelte.ts:482`) and pre-builds
the motion options, so `canLeafTransition` is true and the part takes `divGlobal`/`dynamicGlobal`.
This was the plan's "preset-motion escalation" work item — verified closed: the anchor budget
pins a preset-declared transition at 3 anchors per unit, the leaf, where an `HtmlElement`
escalation would cost 4 (`test/contracts/anchor-budget.spec.ts`, `arm: 'preset'`), and
`motion-ownership.svelte.spec.ts` pins that the rune is constructed. The old
`declaresTransition` gate (`resolve/motion.ts:47`) still carries the historical "KNOWN LIMIT"
only because the vestigial `element.svelte.ts` path still calls it; that file's removal retires
the gate with it.

**Persistent elements:** a part that stays mounted for the component's lifetime (overlay
surfaces) must not resolve an `exit` — Svelte runs an out-transition only when a node is
removed, so it would be dead. Kernel warns in DEV (`warnUnreachableTransition`,
`kernel.svelte.ts:892-899`); `persistent: true` in the spec is the declaration.

---

## 8. The anonymous fast paths inside a resolution

Two helpers hide the sharpest measured edges:

- `consumerAttrs` (`kernel.svelte.ts:174-207`) — ONE `Reflect.ownKeys` (strings and
  symbols in one pass, same order) rather than `for…in` plus `Object.getOwnPropertySymbols`:
  both walk a props PROXY whose ownKeys trap is not free (7.1% of self time on a broad
  update; this function was 20%). The server's `rest_props` is a plain object with no
  symbols, so a bare `for…in` runs there with no key array at all.
- `foldPresentationAttrs` passthrough (`fold.ts:55-71`) — with no layer to fold in, no
  motion key to strip and no consumed selectors, it hands `rest` back **by reference**
  instead of copying it key by key.

---

## 9. Identity — Kernel.id / Kernel.claimId

One formula: `${part}-${seed}`, the seed being the root's `$props.id()` or a family
`value` (`kernel.svelte.ts:962-964`). Ids are SSR-deterministic and survive hydration.
A part a consumer may render twice claims its id with `Kernel.claimId(owner, seed, part)`
(`kernel.svelte.ts:979-989`): the first instance keeps the canonical id (every cross-part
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

| Cost                                                      | Number                                                                     | Context / source                                                                                           |
| --------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Props-proxy `ownKeys` trap                                | 7.1% of self time on a broad update                                        | `kernel.svelte.ts:178-181` (§2, §8)                                                                        |
| `consumerAttrs` itself                                    | 20% of a change touching only `class`                                      | `kernel.svelte.ts:180`                                                                                     |
| `Map.get`, interned module literal vs freshly joined rope | **4.6 ns vs 128.5 ns**                                                     | `classes.ts:25-35`; the whole merge ≈ 198 ns                                                               |
| Class merging (un-cached lane)                            | 8.0% of datagrid SSR self time vs 1.4% on card                             | `classes.ts:21-23` — a grid pays it rows × cells                                                           |
| Default border merged outside the memo                    | 8% self time, largest our-side frame on card SSR                           | `classes.ts:49-57`                                                                                         |
| Per-closure allocation (before L6 hoisting)               | GC 30% of the SSR CPU profile on card-direct                               | `kernel.svelte.ts:225-228`                                                                                 |
| `{@const}` plain-attr leaf                                | **−9.4%** on a card mount, n=800, nine interleaved rounds                  | `element-branches.svelte:79-87` — four accessors cost four signals; one `{@const}` compiles to one derived |
| Flattened variant base class                              | **+225%** button SSR was the un-flattened cost; flattened restores         | `variants.ts:161-165`                                                                                      |
| Splitting `#resolve`'s cheap/expensive halves             | Measured WORSE: card broad 8.3 → 9.2 µs, card-direct 4.9 → 8.5, mount +1.5 | `kernel.svelte.ts:663-667` — a broad update changes `class`, so the expensive half re-runs anyway          |
| Inline `{@render Kernel.render(el)(…)}`                   | A snippet block with a hydration anchor; identifier form is a direct call  | `kernel.svelte.ts:25-29`                                                                                   |
| Literal `<h3>` vs `<svelte:element this={'h3'}>`          | 1 anchor vs 3                                                              | `render-mode.ts:80-83`                                                                                     |
| Symbol attachment on `motion` instead of a spread         | +2 hydration anchors per part (HtmlElement boundary)                       | `kernel.svelte.ts:19-21`, Collapsible/Tree comments                                                        |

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
