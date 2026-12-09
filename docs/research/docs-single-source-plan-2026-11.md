# Docs, llms.txt and MCP from source — implementation plan

Drafted 2026-11-07. Advisor review: Fable 5.1. Decisions taken with the owner:

| Topic          | Decision                                                                              |
| -------------- | ------------------------------------------------------------------------------------- |
| Colocation     | Prose (`docs.ts`) and `examples/` move to `src/lib/components/<name>/`, never shipped |
| Stories        | Fixed-demo stories import the docs example; `template(args)` stories stay             |
| Preset snippet | Exact default classes, derived from `src/lib/preset/default.ts`                       |
| Guides         | Prose stays hand-written; tables come from `manifest.ts` / `default.ts`               |

## Goal

One edit in a source file changes the docs site, `/docs/**/llms.txt` and the MCP server together.
Only prose a human must write (descriptions, use cases, accessibility notes, example captions)
stays hand-written, and it lives next to the code it describes.

## Today (verified 2026-11-07)

- Single-source: props tables (`scripts/sync-props.mjs`, lint-gated); component list
  (`src/docs/registry.ts` globs `shared.ts`); site, llms.txt and MCP `get-component-info` render
  the same `content.svelte`.
- Hand-copied and drifting: 43 `presetCode` strings (wrong in card, accordion, dialog, select vs
  `default.ts`); `componentsSummary` part lists (Dialog misses `Close`, Select misses the popover
  parts it re-exports); `apiSections` in every `content.svelte` (third copy of the part list);
  `argTypes.description` in 47 story files (verbatim `types.ts` JSDoc); 129 docs examples
  overlapping 55 story files; hand-written `swatch/llms.txt`; orphan `context-menu/llms.md`.
- Bug: `src/docs/utils/example-loader.ts:10` rewrites every `$lib/...` import to bare
  `@ixirjs/ui`, so `$lib/utils` is shown wrongly.
- Stories have no play functions, no Chromatic config and no vitest project; CI only runs
  `storybook:build`. 48 files use `template(args)`.

## Order

Fable's order put the move last. It goes second here: the model (phase 3) and the generic page
(phase 4) then glob the final paths once, instead of being rewritten after the move.

---

## Phase 1 — kill confirmed drift (≈1 day)

1. `src/docs/preset-code.ts` (new): `presetCodeFor(slug): string | undefined`. Collect
   `BUILT_IN_PRESET_KEYS` owned by the family (`key === slug || key.startsWith(slug + '.')`, plus an
   explicit alias map for the known exceptions: `date-picker` → `datepicker.*` and
   `date-picker.*`). Call each `defaultPreset[key]()`. The record is frozen plain data (`entry()` /
   `variantEntry()`, `default.ts:45-60`): print `class` flattened and joined, and `variants` /
   `defaults` when present. Skip deprecated keys (the list in the `manifest.ts` header comment —
   export it as `DEPRECATED_PRESET_KEYS` so it is not a second copy). Emit a `setPreset({ … })`
   snippet.
2. `doc-component-page.svelte:84,176`: use `metadata.presetCode ?? presetCodeFor(slug)`. Keep
   `presetCode?` on `ComponentDocMeta` as an override (none set today after step 3).
3. Delete the `presetCode` string from all 43 `shared.ts`.
4. `example-loader.ts:10`: rewrite `$lib/components/<x>` and `$ixirjs/ui/components/<x>` →
   `@ixirjs/ui/components/<x>`, `$lib/utils` → `@ixirjs/ui/utils`, `$lib/preset` →
   `@ixirjs/ui/preset`; anything else throws in DEV (an example importing an internal is a bug).
5. Delete `src/routes/docs/components/context-menu/llms.md`; fold its unique prose into
   `context-menu/shared.ts` first if any is not already on the page.
6. `swatch/llms.txt/+server.ts`: delete; the generic `[component]` route serves `content.svelte`.

Gate: `src/docs/preset-code.spec.ts` — every family's snippet contains each owned non-deprecated
key; card's snippet matches `default.ts` (`card.content`, no `card.media`).

## Phase 2 — colocate (mechanical)

Per family `<n>` (50 dirs, one commit, `git mv` only + path edits):

| From                                        | To                                  |
| ------------------------------------------- | ----------------------------------- |
| `src/routes/docs/components/<n>/shared.ts`  | `src/lib/components/<n>/docs.ts`    |
| `src/routes/docs/components/<n>/examples/*` | `src/lib/components/<n>/examples/*` |
| `props.ts`, `content.svelte`                | stay (generated artifact / page)    |

- Example imports: `$lib/...` → `$ixirjs/ui/...` (the `no-restricted-imports` rule under
  `components/` requires it). Step 4 of phase 1 already handles both prefixes.
- `docs.ts` imports only `import type { ComponentDocMeta } from '$docs/types'`. Check the
  `components/` lint rules allow a type-only `$docs` import; if not, add a narrow override for
  `src/lib/components/*/docs.ts` and `src/lib/components/*/examples/**`.
- Globs to repoint: `src/docs/registry.ts:30`, `src/docs/utils/examples.ts:10-15`,
  `content.svelte`'s `./shared` import, `scripts/sync-props.mjs` if it reads `shared.ts`.
- Packaging — they must never ship:
  - `package.json` `files`: add `"!dist/**/examples/**"`, `"!dist/**/docs.js"`,
    `"!dist/**/docs.d.ts"`.
  - `scripts/prune-dist.mjs`: add `examples` to `FORBIDDEN_DIRS`, `/^docs\.(js|d\.ts)$/` to
    `FORBIDDEN`.
  - `scripts/check-pack.mjs` `FORBIDDEN`: add `/(^|\/)examples\//` and `/(^|\/)docs\.(js|d\.ts)$/`.
  - Verify `svelte-package` resolves `$docs` in `docs.ts` type imports (it emits the file before
    pruning); if not, the `ComponentDocMeta` type moves to a file both sides can reach.
- `scripts/scaffold.mjs`: emit `docs.ts` (TODO prose) and `examples/basic.svelte` for new families.

Gates: `bun run check`, `lint`, `check:pack`, `check:api` (the declaration surface must be
byte-identical), `test:unit`.

## Phase 3 — one content model + MCP tools

`src/docs/model.ts` (new), Vite globs only, same shape as `registry.ts`:

```ts
interface FamilyDoc {
	slug: string;
	meta: ComponentDocMeta; // docs.ts
	parts: { name: string; presetKey?: string; props: PropDefinition[] }[];
	preset: { key: string; record: PresetEntryRecord }[];
	presetCode: string; // phase 1
	examples: { file: string; title: string; description?: string }[];
}
export const families: ReadonlyMap<string, FamilyDoc>;
```

- `parts`: `Object.keys` of the family barrel (`import.meta.glob('/src/lib/components/*/index.ts',
{ eager: true })`), filtered to namespace members — not `atoms.ts`, which Accordion lacks.
  Preset key by convention `${slug}.${kebab(part)}`, else manifest lookup; props from the generated
  `props.ts` by sync-props' export name.
- `examples`: an explicit `examples` array in `docs.ts` (`{ file, title, description }`) — typed and
  ordered, no comment parsing. This replaces the `<DocExample title=…>` lines in `content.svelte`.
- Drop `componentsSummary` and every `apiSections` array; `DocComponentPage` reads `parts`.
  Per-part prose, where wanted, is the part's JSDoc (sync-props already reads it) — no new field.
- `registry.ts` reads `model.ts` (its `parts` come from the barrel, so search gets the real list).

MCP (`src/routes/api/mcp.server.ts`) — additive, the five existing tools unchanged:

| Tool                | Input                | Returns                                                         |
| ------------------- | -------------------- | --------------------------------------------------------------- |
| `get-component-api` | `{ name }`           | JSON text: parts → preset key + props; owned preset records     |
| `get-example`       | `{ name, example? }` | Example source, public imports; no `example` → list with titles |
| `get-preset`        | `{ key }`            | Default record for one key (classes, variants, defaults)        |

No raw `get-component-source`: Bond/part source teaches internal `$ixirjs/ui` imports and would put
`src/lib/**` into the server chunk. Update `docs/api/mcp-evolution.md` (additive addendum) and
`mcp.spec.ts` (`tools/list` order gains three names).

Gate: `src/docs/model.spec.ts` — for every family: `docs.ts` exists; every `examples/*.svelte` is
listed in `docs.ts` and vice versa; every owned manifest key maps to a part (or is deprecated);
every part has a props table; every example's rewritten imports name a real package export
(`package.json` `exports`).

## Phase 4 — stories and pages read the model

- Stories: a story whose body is a fixed demo becomes `<Story name="Basic"><Basic /></Story>`,
  importing `../examples/basic.svelte`. `template(args)` stories keep their template. Delete
  `argTypes.description` everywhere; keep `control`. Confirm addon-docs still shows the JSDoc text
  (svelte2tsx); if it does not, generate `argTypes` from `props.ts` in one helper rather than keep
  the copies.
- Pages: `docs/components/[component]/+page.svelte` renders `DocComponentPage` from `model.ts` for
  every family. Delete the ~36 `content.svelte` files that only list examples and `apiSections`.
  The 14 with `extra` / `installationNote` / `preset` / `apiReference` snippets keep a
  `content.svelte` that passes only those snippets.
- `api/docs.ts` and `[component]/llms.txt` discover families from `model.ts` instead of
  `content.svelte` globs, so a family with no bespoke page is still served.

Gates: `storybook:build`; `src/routes/api/docs.spec.ts` (renders every doc); MCP `list-docs` output
lists the same 50 components as before.

## Phase 5 — guide tables

Audit the preset, styling, variants and quick-reference guides for hand-kept key or part tables.
Replace each with `<DocPresetTable family=… />` / `<DocPartsTable family=… />` reading `model.ts`.
The prose around them is untouched. Gate: `docs.spec.ts` render plus a snapshot of each table's
key column against `BUILT_IN_PRESET_KEYS`.

## Risks

- **Public API (ADR 0011):** none. Docs routes, MCP tools and `shared.ts`/`docs.ts` are outside
  `docs/api/current-baseline.json`; `check:api` must stay unchanged after phase 2.
- **Shipping docs by accident:** guarded three ways (files, prune-dist, check-pack).
- **Preset key ownership:** prefix matching misses cross-family keys (`date-picker.*` resolved by
  popup parts, `card.body` as a layer over `card.content`). The alias map and the model spec make a
  miss fail loudly instead of silently.
- **Bundle:** `defaultPreset` and the barrels are already in the docs site; examples stay lazy
  globs. No new weight in the MCP chunk beyond the model's eager metadata.
- **Storybook descriptions:** if addon-docs does not read JSDoc for these components, the controls
  panel loses text until the `props.ts`-backed helper lands.
