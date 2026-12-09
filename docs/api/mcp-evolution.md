# MCP document boundary

Reviewed 2026-09-20. Scope: the documentation site's `/api/mcp` endpoint.

## Today

Clients discover five tools (`list-docs`, `get-doc`, `get-component-info`, `search-docs`,
`craft-component`) and three prompts (`create-component`, `fix-component`, `improve-component`).
For example, `get-doc({ slug: ' PRESET ' })` returns the preset Markdown as MCP text content.
Component lookup similarly normalizes names. Search is case-insensitive literal matching,
ordered by document slug and line, with a default limit of 30 and a supported maximum of 100.
Crafting accepts an omitted action or `create`, `improve`, or `fix`.

## Invariants and approved corrections

Tool and prompt names, argument schemas, successful response text, source precedence, transport
methods, and the process-local successful-document cache remain supported. Existing internal
`readDoc` callers retain `Promise<string | null>`.

The approved correction distinguishes missing documents from failed loads. Missing, invalid,
and failed tool operations carry `isError: true`; useful diagnostic text remains available.
Search retains collected matches but marks the response as an error and names unavailable pages
when a visited document fails. Failed route responses cannot enter the successful-document cache.
Concurrent readers share one pending load, and a failed attempt is evicted so a later call retries.
Prompt guidance now names the current plain Bond and Kernel authoring model.

## Tomorrow and additive evolution

A future document source can supply the same loader contract without changing tool arguments or
successful text responses. Keep source precedence explicit and preserve the existing read adapter.
Additional diagnostic metadata must coexist with text content; do not replace existing tool names,
require new arguments, or reinterpret literal search as ranked search without another review.
External consumers' assumptions about historical error metadata are unknown; this correction was
explicitly approved. No compatibility retirement is scheduled.

## Checks and rollback

`src/routes/api/docs.spec.ts` covers the real corpus, discovery, links, and the legacy read adapter.
`src/routes/api/doc-store.spec.ts` covers shared pending loads, empty success, missing documents,
synchronous/asynchronous failure, retry, and unsuccessful HTTP responses.
`src/routes/api/mcp.spec.ts` exercises the actual MCP HTTP handler with controlled document outcomes,
covering initialization, discovery, calls, prompts, limits, and partial-search errors.

Rollback restores the previous loader and MCP implementation together; there is no persisted-data
migration. Process restart clears the cache.

## 2026-11-06 addendum

Additive only: no tool, prompt or argument changed. The new `vite-plugin` guide
(`src/routes/docs/vite-plugin/llms.txt/content.svelte`) is discovered by the existing glob, so
`list-docs`, `get-doc` and `search-docs` serve it without code changes. `get-doc`'s slug example,
the shared import rules and the `create-component` / `improve-component` prompt texts now name the
`ixir()` plugin and the `recipes.ts` + `fuse.json` fusion seam.

## 2026-11-07 addendum — mcp-handler 2.x

Runtime upgrade: `mcp-handler` 1.1.0 → 2.3.1 on `@modelcontextprotocol/server` 2.x (MCP SDK v2),
`zod` 4.6.7. Tool and prompt names, arguments and successful text are unchanged; schemas are now
passed as `z.object(...)`, which serializes to the same JSON Schema. The handler serves the
2026-07-28 protocol natively and 2025-era Streamable HTTP through the SDK's stateless fallback
(`mcp.spec.ts` still initializes at `2025-03-26`). Removed by the upgrade: the HTTP+SSE transport
(`/api/sse`, `/api/message`) and session GET/DELETE, which now answer `405`. Since 2.x no longer
filters by path, the route moved from `api/[transport]` to `api/mcp`, so `/api/mcp` stays the only
endpoint. Prompt texts additionally recommend by-name part imports for repeated parts.
Rollback: restore `mcp-handler@1.1.0`, the `[transport]` route and the raw-shape schemas together.

## 2026-11-09 addendum — structured component tools

Additive only: the five tools, three prompts and their arguments and successful text are
unchanged. Three tools join the end of `tools/list`, all read from `src/docs/model.ts` (the same
model the docs pages use) rather than from rendered markdown:

- `get-component-api { name }` — JSON: the family's parts (`name`, `presetKey`, prop table) and the
  default preset records it owns.
- `get-example { name, example? }` — the example's source, which imports only published
  `@ixirjs/ui` specifiers; without `example` it lists the family's examples with titles.
- `get-preset { key }` — the default record (classes, variants, defaults) for one preset key.

There is deliberately no source-reading tool: Bond and part source teaches internal
`$ixirjs/ui` imports and would bundle `src/lib/**` into the server chunk. Existing clients that
only call the five original tools see no change. Rollback removes the three registrations; no data
or schema migration is involved.
