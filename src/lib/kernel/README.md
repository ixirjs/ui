# `kernel`

The element-authoring seam every family uses. Import `Kernel` from
`$ixirjs/ui/kernel/kernel.svelte`; import part prop types from `$ixirjs/ui/authoring` and behavior
models from `$ixirjs/ui/capability`.

## Current surface

| Operation        | Responsibility                                                                           |
| ---------------- | ---------------------------------------------------------------------------------------- |
| `Kernel.element` | Resolve a part's props, preset, classes, attributes and handlers into an element handle. |
| `Kernel.render`  | Select the compiled leaf for parts that need renderer or motion dispatch.                |
| `Kernel.context` | Share a plain state class through Svelte context.                                        |
| `Kernel.id`      | Derive deterministic part IDs from a root seed.                                          |
| `Kernel.claimId` | Claim and release an owner-scoped ID when duplicate part identities need suffixes.       |
| `Kernel.compose` | Compose consumer-first handlers, skipping the part handler when the event is canceled.   |

A plain part spreads `el.attrs` on its literal tag. A part needing transitions, a polymorphic tag,
or a custom/preset renderer binds its leaf once:

```svelte
const leaf = Kernel.render(el);
{@render leaf(el, children)}
```

Do not inline `Kernel.render(el)` as the render-tag callee: the identifier form avoids a dynamic
snippet block and its hydration anchor. Do not dispatch solely for an animate-only attachment.
See [AGENTS.md](../../../AGENTS.md) for the complete rules and canonical examples.

How a part resolves internally — the init/read split, the static L1/L2/L4/L6 lanes, the class
memo rules, the attribute merge table, the motion cascade and the measured costs behind each
decision — is the single source of truth in
[docs/architecture/kernel-resolve.md](../../../docs/architecture/kernel-resolve.md).

## Layout

| Path                               | Owns                                                                   |
| ---------------------------------- | ---------------------------------------------------------------------- |
| `kernel.svelte.ts`                 | `Kernel.element`/`Kernel.render`, the lanes, and the Kernel facade.    |
| `context.ts`                       | `Kernel.context`, `Kernel.id`, `Kernel.claimId`, `Kernel.compose`.     |
| `element-render.svelte`, `render/` | Compiled leaf selection, rendering, lifecycle and prop interpretation. |
| `element/`                         | `HtmlElement`/`SvgElement` escalation leaves and the motion runtime.   |
| `renderer.svelte`                  | Mounts a custom `base` component renderer with its resolved props.     |
| `snippet.svelte`                   | Adapts a `base` snippet renderer to the component-renderer shape.      |
| `resolve/`                         | Preset, class, variant and motion resolution.                          |
| `merge.ts`                         | Attribute/style merging and composed handlers.                         |
| `types.ts`                         | Shared rendering types.                                                |
| `presentation.svelte.ts`           | Prop packets for wrappers forwarding props to another component.       |

## Invariants

- State lives on the Bond; parts call its methods and project state into attributes.
- Pass rest props as a thunk. Do not spread the reactive proxy into a derived object.
- Declare derived values before passing them to `Kernel.element`, which resolves during init.
- Consumer handlers run first; canceled events skip the part's handler. Never invoke a merged
  handler a second time.
- Preset rendering and motion must remain observable even when the consumer supplies neither.
- `oninit` runs synchronously during SSR and client initialization; its returned cleanup runs on
  client teardown. Do not install a competing lifecycle owner.
- Rendering dispatch must not acquire reactive dependencies on shared collection membership.

The former plan/node/Atom runtime and `defineBond`/`definePart` authoring seams are historical,
not alternatives to this API. Read the [family recipe](../../../docs/research/whiteboard-migration-recipe.md)
for the current shape and [API policy](../../../docs/api/README.md) before changing reachable contracts.
