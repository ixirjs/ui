# ADR 0012: One readability cleanup window

## Status

Accepted by the maintainer on 2026-11-01 ("include public removals"). This is a single, bounded
exception to [ADR 0011](./0011-additive-first-api-compatibility.md). 0011 stays the policy for
everything after it.

## Decision

The implementation is hard to follow. Most of the cost is accidental: pass-through barrels and
wrappers, dead lanes left by the 2026-08-27 runtime deletion, and duplicate members. For one pass,
removing those is allowed even where the declaration is frozen or publicly reachable. The
conditions are:

- each removal is listed below with its replacement;
- the replacement is already reachable today, so a consumer migrates by changing one import or one
  member name;
- rendered output, ARIA, callbacks and performance gates stay as they are.

`docs/api/current-baseline.json` and the `src/lib/test/compatibility/` fixtures are **not**
regenerated. Each changed declaration carries a review record in `docs/api/reviews.json` that cites
this ADR, and the frozen consumer still compiles. After this, 0011 applies unchanged.

## Removed, and what replaces it

### Pass-through modules (declaration paths only; every symbol is still exported from its source)

| Removed                                                           | Import instead                                                      |
| ----------------------------------------------------------------- | ------------------------------------------------------------------- |
| `components/index.ts`                                             | the family barrels (it had no importer)                             |
| `components/overlay/index.ts`                                     | `components/overlay/model.svelte` (and siblings)                    |
| `components/element/index.ts`                                     | `kernel/element` (`@ixirjs/ui/components/element` is unchanged)     |
| `attachments/index.ts`                                            | the attachment file (`attachments/clickout.svelte`, …)              |
| `attachments/portal.svelte.ts` (`portal(target)`, `port`)         | `port(node, target)` from `utils/port`                              |
| `runes/index.ts`                                                  | `runes/virtual.svelte`, `runes/color-scheme.svelte`, …              |
| `capability/models/index.ts`                                      | `capability` (its one barrel)                                       |
| `capability/models/interaction-policies.svelte.ts` + `/shared.ts` | `capability/models/interaction-policies.ts`                         |
| `kernel/resolve/index.ts`                                         | the resolve leaf files                                              |
| `accordion/atoms.ts`                                              | `accordion-root.svelte` (`Accordion` is unchanged)                  |
| `datagrid/{cell,column,row}/index.ts`                             | the part files (namespace parts unchanged)                          |
| `portal/surface/index.ts`, `portal/layering/index.ts`             | `portal` barrel (unchanged exports)                                 |
| `select/item/index.ts`                                            | `select` barrel                                                     |
| `tooltip/bond.svelte.ts`                                          | `TooltipBond`, `TooltipBondProps` from the `tooltip` barrel         |
| `combobox/combobox-selections.svelte`                             | the same `Select.Selections` part (`Combobox.Selections` unchanged) |

### Dead or duplicate API

| Removed                                                         | Why / instead                                                                              |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `SelectItemController`, `SelectItemControllerProps`             | Never constructed. Its context was never shared, so `selectItem()` always got `undefined`. |
| `selectItem` attachment (`select/item/attachments.svelte`)      | Same. The popup `selectItem` factory is unaffected.                                        |
| `DropdownMenuItemControllerInterface`, `…ControllerProps`       | Its only implementer was `SelectItemController`.                                           |
| `Select.Item` snippet `selectItem: SelectItemController<T>`     | The type is now `SelectItemAtom<T>`, the object it always actually was.                    |
| `PopoverStateProps`, `PortalStateProps`, `ContextMenuBondProps` | Aliases of `PopoverBondProps`, `PortalBondProps` and `DropdownMenuBondProps`.              |
| `ExitAccordionItemBodyParams`                                   | Alias of `EnterAccordionItemBodyParams`.                                                   |
| `VARIANTS_SKIP`, `ComponentBaseValue`, `SnippetBaseValue`       | Aliases of `PRESET_SKIP`, `Component` and `Snippet`.                                       |

### Kernel and utility leftovers

| Removed                                                                                | Why / instead                                                                                       |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `divPlain`, `headingPlain` render modes and leaves, `PlainAttrs`                       | Unreachable: the Kernel never asked for the plain lane.                                             |
| `FORWARD_BODY_ARG`, `RendererAdapter`'s `forwardBodyArg`                               | Only a test probe used it. A renderer gets the body with the part's argument.                       |
| `elementBranch`, `componentBranch` exports                                             | Internal to `element-render.svelte`.                                                                |
| `render/lifecycle.svelte` (`createLifecycleKey`, `getLifecycleProps`, `lifecycleType`) | Symbol lifecycle keys left with the old runtime. `LifecycleAttachment` now lives in `kernel/types`. |
| `mergeAtomProps`, `mergeAtomPresentationProps`, `PresentableAtom`                      | Atom-era. `mergePresetProps` stays.                                                                 |
| `mergePresetClasses`                                                                   | Alias of `mergeClassesWithPreset`.                                                                  |
| `kernel/resolve/cache` (`getCachedOwnSymbols`, `ResolvedProps`)                        | One caller; folded into `fold.ts`. `ResolvedProps` is exported from `resolve/variants`.             |
| `utils/state` (`defineState`, `defineProperty`, `StateDefiner`)                        | No caller, already deprecated.                                                                      |
| `getElementId`                                                                         | No caller, already deprecated. Use `Kernel.id(seed, part)`.                                         |
| datagrid `get/setDatagrid*Context`, `DATAGRID_ROW_CONTEXT_KEY`                         | Now `DatagridHeaderContext`, `DatagridRowContext`, `DatagridRowRenderContext` (`Kernel.context`).   |

### Added

- `StagedChange` (capability): the one staged open-change context, which replaces five copies.
  Collapsible gains the microtask clear the other four already had.
- `scaleFade`, `stopMotion`, `ScaleFadeParams` and `TransitionFunction` on the `authoring` barrel,
  so families stop importing them through a facade.

## Kept on purpose

`PopupBond.mountItem`, `unmountItem` and `contentRole` duplicate `registerItem`, `unregisterItem` and
`ariaHasPopup`, but a frozen consumer (`test/compatibility/popup-contract.type-test.ts`) names them.
They stay as `@deprecated` one-line aliases instead of breaking that consumer.

## Consequences

The module graph loses 25 files under `src/lib` and their import edges. A consumer on a removed deep path
or a removed member gets a type error that names it, and the table above gives the one-line fix.
Nothing was removed only for being old: every entry either forwards to something that stays or is
dead.
