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
