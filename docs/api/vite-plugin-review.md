# `@ixirjs/ui/vite` — API review (2026-10-21)

New entry point: the `ixir()` Vite plugin. Additive: no existing export, prop, preset key or
rendering capability changes, and a consumer who does not install the plugin compiles and renders
exactly as before. Recorded in `reviews.json` against these keys: `exports:./vite`,
`surfaces:./vite`, `declarations:dist/vite/index.d.ts`, `metadata:dependencies` (`magic-string`),
`peerDependencies:vite`, `peerDependenciesMeta:vite` (optional).

Shipped surface: `ixir`, `IxirOptions`, `IxirScope`, `IxirFuseOptions`, `IxirNote`. The transform
(`dist/vite/transform.js`) is internal and not exported.

## Today / tomorrow card

**Today.** `plugins: [ixir(), sveltekit()]` in `vite.config.ts`.

- `ixir()` with no options turns `staticParts` on and `fuse` off. `staticParts` rewrites
  `<Card.Root>` to a local alias only when import and re-export resolution proves the member is an
  immutable export. The rendered DOM is unchanged. Hydration comments drop: −6 anchors per card.
- `ixir({ fuse: true })` replaces each static Card root subtree, each DataGrid row, each
  AccordionItem, each Tree node and each Input field (`Input.Root` + `Input.TextControl`) with one
  generated component. It calls the same recipes the shipped parts call. For the same input, the
  HTML is identical except for two things:
  - fewer hydration comments;
  - ARIA links the server could not know before: a fused Card root renders `aria-labelledby` /
    `aria-describedby`, and a fused Tree header `aria-owns` / `aria-controls`, on the server.
    Unfused, these arrive at hydration. This is an accessibility correction, which is why `fuse` is
    opt-in.
- `false`, `{ include, exclude }` (per optimization and plugin-wide), `fuse.families` and `debug`
  give full control. `debug` reports every applied and skipped decision with its reason.
- Absence: with no plugin, or with `ixir({ staticParts: false })`, the output is byte-identical to
  today. Repeated transforms of the same source are deterministic: content-hashed virtual ids that
  are keyed by the caller.

**Invariant.**

- Order: the plugin runs before `svelte()` (`enforce: 'pre'`).
- Fallback: it never rewrites what it cannot prove. Unresolvable modules, object barrels, `let`
  exports, shadowed names, spreads, directives, `bind:`, attachments, named snippets and `{@const}`
  on a part are all left as written. The one exception is a `bind:` a part's manifest declares
  (`Input.TextControl`'s `value`): it reaches the recipe as `[get, set]` built at the call site.
- Identity: fused units keep one `$props.id()` per unit. Ids, registration, `onDestroy` release,
  context publication for snippet children, factory substitution and selection gating all come
  from the shipped recipes.
- Order-sensitive families (`"ordered"` in `fuse.json`) are refused when a snippet that could
  initialize a part precedes a fused part.
- HMR: every barrel, manifest and recipe a decision read is registered with `addWatchFile`. A
  virtual id carries its caller, so a restarted server regenerates it on demand.
- Dependencies: `magic-string` (already transitive through Svelte), `svelte/compiler` (peer) and
  `vite` (optional peer, only for consumers of `./vite`).

**Tomorrow.** Credible pressure:

- more fusible families, such as List and Menu items;
- a new Kernel lane that a recipe needs to opt into;
- a Svelte compiler change that makes member-expression tags static on its own.

**Evolution.** Each of these is additive:

- A new family ships its own `fuse.json` and recipes. The plugin's schema only gains optional
  manifest fields: `ordered` and `inert` were added this way, then `dispatch`, `gate` and
  `fallback` for parts that render through a Kernel leaf (AccordionItem), then `bind` for a leaf
  part's declared bindings (Input), then `lazy` for a literal part whose element always renders but
  whose children wait for its recipe's `live()` (Tree's body, built on a node's first open; the
  recipe returns `{ el, live }`), then `id: false` for a root that derives no part ids (Button: no
  `$props.id()`, which writes a server hydration marker), then `element: false` for a root that renders no element of its own (Popover, DropdownMenu: its template is its children and its recipe returns `{ bond }`)). A dispatching part's recipe returns `{ el, leaf, args }` (a
  gated one adds `open`), and the generated component renders `{@render leaf(el, children, args)}`
  exactly as the shipped part does. A root prop the family writes back (Tree's `open`, Input's
  `value`) is a writable `$derived` in the recipe: it follows the caller until written, as an unbound
  prop does; `bind:` on a root is still refused.
- A new optimization is a new optional key in `IxirOptions`, off by default unless it is
  output-neutral like `staticParts`.
- If Svelte makes member tags static, `staticParts` becomes a no-op. It stays accepted and does
  nothing.
- Collision risk: none with component props. The options live only in the build config.
- Implementer risk: a third-party `fuse.json` would depend on the recipe call convention, which is
  `(id, input, rest, unit) => { bond, el }` for a root and `(rest, bond, bindings?) => el` for a
  leaf. It is
  documented in each manifest's `$comment`, and only new optional arguments may be appended.

**Check.**

- `src/lib/vite/ixir.spec.ts`: resolution proofs, every refusal, nested units, DataGrid ordering,
  dispatching and gated parts, restart regeneration, dependency tracking, and fused-vs-unfused SSR
  HTML for Card, three DataGrid fixtures, four AccordionItem, four Tree and three Input fixtures
  (bound and function-bound fields among them).
- `bun run test:fused`: the unchanged Card, DataGrid, Accordion, Tree and Input server and browser
  suites, re-run with fusion on, including selection, keyboard, checkbox callbacks, two-way
  `bind:value` and hydration through the dev-server virtual module path.
- `bun run check:consumer`: the frozen consumer, unchanged.
