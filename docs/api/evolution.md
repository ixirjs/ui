# Family evolution decisions

Exception adopted 2026-09-21: the user approved complete removal of `ZLayer`.
References to its retention below describe the original baseline and are superseded by the
[portal correction decision, migration and rollback](./portal-correction-review.md).

Every row retains all baseline exports/types and their members, not only the examples named here.
These are design decisions from source/type inspection. They are **not** proof that every member's
runtime contract has been characterized. Shared rules apply per prop/method through the inventory;
new or changed members require the individual review card in [the policy](./README.md).
See [member-level reviews](./member-review.md) for the inspected Kernel/Input tranche and its
explicitly remaining coverage gaps.

| Facade         | Today: preserve                                                                | Tomorrow: extension path / trap                                                                                                             |
| -------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| accordion      | Callable Accordion, AccordionItem parts, value/values, factories and callbacks | Additional selection/navigation policy must preserve single/multiple semantics and no-op callback gating                                    |
| alert          | Parts, disabled/dismissal state, factory and snippets                          | New alert presentation through presets; never repurpose native callbacks                                                                    |
| avatar         | Image/fallback rendering and props                                             | New loading/fallback choices are opt-in; preserve current fallback timing                                                                   |
| badge          | Props, children/snippet shape, preset selectors                                | New visual variants belong to application augmentation, not library unions                                                                  |
| breadcrumb     | Existing parts and augmentation interfaces                                     | Alternate separators/overflow coexist; keep link semantics                                                                                  |
| button         | Native attributes, render props, augmentation                                  | New library props must not capture existing consumer variant/base props                                                                     |
| calendar       | Date/range/start/end, pivote, limits, factory, day model                       | Locale/time-zone additions are opt-in; keep Date representation and pivote spelling                                                         |
| card           | Namespace/direct parts, factory, snippet CardBond, getBond identity            | Retain structural class return type and factory; no wrapper or narrowed handle. New rendering feature must not change current literal parts |
| checkbox       | Checked binding, native and semantic callbacks, snippets                       | New states cannot reinterpret current booleans or event ordering                                                                            |
| chip           | Chip and ChipCloseButton, dismiss interaction, snippets                        | New close presentation preserves cancellation and native events                                                                             |
| collapsible    | Header/body/indicator, binding, factory, motion                                | New disclosure policy remains optional; keep current lifecycle channels                                                                     |
| combobox       | Query/custom selections, selected labels, callbacks, family interface          | Independent declared state contract contains implementation changes; preserve arrays, object identity and root-owned disposal               |
| container      | Existing element, props and snippet presentation                               | Layout variants via presets; no wrapper migration                                                                                           |
| context-menu   | Pointer anchor, menu parts, open state and augmentation                        | Additional trigger policy is opt-in; preserve keyboard/accessibility behavior                                                               |
| datagrid       | Row/column/cell APIs, string selection IDs, sorting, row data, factories       | Data-backed/windowed sources must preserve identity, generics and factory substitutes; do not remove renderer capabilities for speed        |
| date-picker    | Date/range selection, calendar subpickers, popup contract                      | New formats/locales do not replace Date values or existing picker commands                                                                  |
| dialog         | Modal parts, open callback, factory, focus/portal ownership                    | New modal policies preserve default focus, containment and dismissal                                                                        |
| divider        | Element attributes and presentation                                            | Orientation/style extension through existing props/presets                                                                                  |
| drawer         | Drawer parts and Slideover-named types, factory and motion                     | Preferred naming may add aliases; never remove existing type names                                                                          |
| dropdown-menu  | Parts, checked/item metadata, callbacks, menu state                            | New item behaviors retain current metadata and cancellation; no replacement collection protocol                                             |
| element        | HtmlElement/SvgElement, as/base, motion and lifecycle props                    | New renderer strategy must preserve all accepted channels, merge order and forwarding                                                       |
| form           | Callable Form, Field namespace, validation sources, native submit              | Provider integrations use ValidationSource; retain native-submit timing and renderless behavior                                             |
| form/field     | Existing nested subpath and Field types                                        | Keep both form entry routes; optional metadata must not alter field error routing                                                           |
| icon           | Current content/snippets, attributes and rendering                             | Alternative icon sources via existing composition; no mandatory icon provider                                                               |
| image          | Native image props and loading behavior                                        | New fallback/loading options do not change current defaults                                                                                 |
| input          | All controls, aliases, parsed value channels and factory                       | New formats add controls or optional policies; preserve existing value/date/number/files/checked channels                                   |
| kbd            | Kbd, Shortcut and their props                                                  | Platform notation can be opt-in; keep current formatting                                                                                    |
| label          | Native labeling, content and render props                                      | Extra presentation does not replace for/id semantics                                                                                        |
| lazy           | Existing deferred rendering and children contract                              | New scheduling choice preserves current loading and teardown semantics                                                                      |
| link           | Native navigation and renderer contract                                        | New routing integration is optional; do not require a router                                                                                |
| list           | Namespace/direct parts, class/preset behavior                                  | Extra item policy must not silently activate another family's preset fallback                                                               |
| pagination     | Parts, current page state and factory                                          | Unknown totals/server paging require opt-in semantics, not reinterpretation of current counts                                               |
| popover        | Positioning, open callbacks, root-owned state                                  | Independent state signatures; preserve current anchor/portal defaults                                                                       |
| popover-dialog | Existing fused composition and family view                                     | Internal popup/modal composition can change behind the same parts and containment behavior                                                  |
| portal         | Portal/Portals/ActivePortal/Teleport/PortalSurface/ZLayer and target types     | Additional targets/bands preserve existing precedence and named layer relationships                                                         |
| progress       | Linear/circular values and presentation                                        | Additional modes preserve current range and ARIA output                                                                                     |
| qr-code        | Current props and optional QR peer dependency                                  | Alternate encoder cannot become a mandatory dependency for unrelated consumers                                                              |
| radio          | Radio and RadioGroup, values and snippet state                                 | New item presentation preserves grouping, focus and selection behavior                                                                      |
| root           | Provider/root portal IDs and children                                          | New scope defaults cannot change nested overlay targets                                                                                     |
| scrollable     | Viewport/content/track/thumb, factory and pointer behavior                     | New axes/devices retain scrolling and cleanup; use existing presentation seams                                                              |
| select         | Generic root props, arrays/string state commands, options, labels, query       | Keep existing generic defaults; data-backed navigation independent of mounted items; do not silently tighten values to strings              |
| sidebar        | Existing parts/state and animation helper                                      | New layout policy keeps existing bindings and motion contracts                                                                              |
| slider         | Value callbacks, thumb/track snippets and resolved props                       | Multi-thumb or scale changes require separate optional semantics; retain keyboard/ARIA behavior                                             |
| stack          | Root/item and factory composition                                              | New layout/window policy does not change bindable state or child ownership                                                                  |
| stepper        | Stepper/Step, navigation and factories                                         | Validation/async navigation is opt-in; retain current synchronous commands                                                                  |
| swatch         | Current color/presentation props                                               | New color representations coexist rather than replace current accepted values                                                               |
| switch         | Checked state and thumb snippet                                                | New visual variants preserve boolean state and resolved snippet attrs                                                                       |
| tabs           | Tabs/Tab parts, bindings, presets and factories                                | Lazy panels/additional activation policy are opt-in; preserve default activation and ARIA                                                   |
| textarea       | TextareaInput/TextareaControl aliases, value and state                         | New sizing/formatting options preserve aliases and native input behavior                                                                    |
| toast          | Toast/Toaster, queue/options, duration, close reasons and factory              | New queue policies preserve current IDs, dismissal, timing and cleanup                                                                      |
| tooltip        | Hover profile, parts, delay/open behavior, family interface                    | New trigger policy must not silently alter current hover/focus timing                                                                       |
| tree           | Recursive state, factory, per-slot presets and selection                       | New data sources/windowing preserve hierarchy, seeded identity and cross-node navigation                                                    |

## Cross-family interfaces

| Entry / surface             | Today                                                                                    | Tomorrow                                                                                             |
| --------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Package root                | Curated values/types, setPreset, createVirtual                                           | Additive exports; no forced subpath migration                                                        |
| preset                      | Closed records, keys, fallback/layer composition, global installation and contextual set | Optional record fields do not reinterpret attrs; preserve augmentation and request isolation         |
| shared                      | Kernel plus model factories and motion primitives                                        | Implementation must satisfy independently owned contracts; compile and run external authoring        |
| utils                       | cn, defineVariants, isBrowser and types                                                  | No expanded generic utility toolkit without demonstrated need                                        |
| experimental                | Concrete classes and canonical popup authoring                                           | Visible reviewed changes; preserve any contracts reachable through stable surfaces                   |
| root.css                    | Published stylesheet path                                                                | Keep path and documented tokens; visual changes require review beyond declaration snapshots          |
| Callback context            | value plus event/bond/reason metadata                                                    | Optional additions; keep ordering, identity and native event semantics                               |
| Prop augmentation           | Interface merging and \*ExtendProps routes                                               | Keep canonical declarations and both routes; do not replace interfaces with aliases                  |
| VirtualOptions/Virtualizer  | Stable keys, count/version tracking, three spreads, pinned item                          | New layout modes remain optional; preserve vertical default, SSR seed and active-descendant presence |
| Peer/toolchain requirements | Current package peer ranges; installed Svelte/TypeScript rehearsal                       | Validate the claimed minimums before raising requirements or widening support claims                 |

## Portal identity, absent targets, and band ordering

- **Today:** `<Portal.Outer id={id}>` registers synchronously for SSR and sibling lookup.
  Changing `id` now moves that same Bond's registry entry when effects settle, matching its
  live DOM identity. Factory identity and identity-guarded teardown remain unchanged.
- **Approved behavioral exception:** `port(node)` still moves to `document.body`;
  `port(node, undefined)` now leaves the node in place and returns inert cleanup. Previously
  explicit `undefined` also selected the body despite the documented no-target guard.
  Teleport and PortalSurface pass potentially absent sinks; the `portal()` attachment still
  defaults its target to body. Consumers intentionally passing undefined for body mounting
  migrate to `port(node)` or `port(node, document.body)`. Rollback is restoring the old default
  initializer; no exports or caller types change.
- **Tomorrow / additive path:** dynamic hosts and disappearing sinks use the same API without
  body escape or replacement Bond objects. Future mounting options must preserve these calls.
- **Checks:** `portal-atom.svelte.spec.ts` covers repeated renames, target lookup and teardown;
  `port.svelte.spec.ts` covers omitted, undefined and concrete targets. Existing composition
  and SSR checks remain unchanged.
- **Band decision (accepted requirement, not implemented):** within one portal, named bands
  must strictly dominate open rank: modal stays above positioned regardless of overlay count.
  Rank orders owners within their band; explicit z-index and anchor relations remain overrides.
  Current `base + rank` arithmetic does **not** meet this requirement. A follow-up needs a
  compatibility-reviewed additive ordering path, including custom bands, numeric layers,
  exit-rank retention and existing ZLayer consumers; this fix does not change their values.

## Runtime behaviour changes — 2026-09-24 audit (rounds 1–3)

Declaration diffs are carded in `reviews.json`; these are the rendered/runtime changes with no
type-level trace, recorded so none is mistaken for an implementation detail. Each has a spec.

| Family                     | Change                                                                                                                                                                        | Consumer impact / migration                                                        |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| checkbox                   | The native input is the focusable, labelled control; the root drops `role="checkbox"`/`aria-checked` and exposes `data-checked`                                               | Style/query `[data-checked]` or the input instead of `[role=checkbox]` on the root |
| switch                     | Checked colour comes from `data-[checked=true]:` on the base class                                                                                                            | A consumer colour override needs `data-[checked=true]:bg-*`                        |
| radio                      | Children render beside the indicator; `readonly` blocks changes; group is `role=radiogroup` with roving arrows; `name` stays opt-in                                           | None unless a test relied on children being dropped                                |
| dropdown-menu/context-menu | Roving tabindex (`tabindex="-1"` except the active item); Enter/Space run the item `onclick`; arrows `preventDefault`                                                         | Menus no longer expose every item as a Tab stop                                    |
| select                     | Select-only trigger is `role="combobox"`; a plain button when a query input is attached (client)                                                                              | Query `[role=combobox]` rather than `[role=button]` for select-only triggers       |
| tooltip                    | Opens on focus, 150 ms close delay, hover content persists, no click toggle, no `aria-haspopup`/`aria-expanded` on the trigger                                                | Click-to-toggle tooltips need a Popover                                            |
| tabs                       | One Tab stop with no value (first enabled tab); value-less Tabs select the first enabled tab, not the second registered                                                       | A consumer relying on the second tab being auto-selected must pass `value`         |
| accordion                  | Header toggles on click (not pointerdown); invalid `aria-selected` removed; indicator also renders `data-controlled-by`                                                       | `data-controled-by` kept (deprecated)                                              |
| breadcrumb                 | Root `role="navigation"` + `aria-label`, `ol`/`li` wrappers, an item without `href` gets `aria-current="page"` and no `href=""`                                               | A current item no longer links to itself                                           |
| datagrid                   | APG grid keyboard model (single Tab stop); `aria-selected`/`aria-multiselectable` only when selectable                                                                        | Rows of a non-selectable grid no longer carry `aria-selected="false"`              |
| dialog/drawer              | Header/Footer/Body lose `banner`/`contentinfo`/`region` roles and the body's `aria-live`                                                                                      | None; ids and title heading unchanged                                              |
| sidebar                    | Content owns its id on the panel; the portal it opens is `<id>-portal` (as Dialog.Content); trigger gets `aria-expanded`/`aria-controls`; content `inert` when collapsed to 0 | Code addressing the old portal element by the content id must use `<id>-portal`    |
| alert                      | `Alert.Close` dismisses (closed alert renders nothing); consumer `role` overrides the default `alert`                                                                         | Pass `bind:open`/`onopenchange` to keep an alert visible                           |
| toast                      | Pauses on hover/focus; `politeness` prop (default `polite`, as before; `off` inside a live region)                                                                            | None by default                                                                    |
| form/field                 | `aria-describedby` includes the error id while invalid; the group drops `aria-describedby`/`aria-invalid`                                                                     | None                                                                               |
| input (pin/file)           | Id/`aria-*` move to the focusable element; the file input is `tabindex="-1" aria-hidden`                                                                                      | `label for` now resolves                                                           |
| pagination                 | `onpagechange` is a component callback (previously fell through to the `<nav>` as a DOM attribute)                                                                            | None                                                                               |
| button                     | `type="button"` only when rendered as a `<button>`                                                                                                                            | Anchors no longer get `type`                                                       |
| calendar                   | Grid label is the full month and year; `role="group"` root replaces `application`; roving day focus                                                                           | Query the grid by role, not its old short label                                    |
