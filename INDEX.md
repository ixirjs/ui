# Repository index

`@ixirjs/ui` is a Svelte 5 + TypeScript component library with a SvelteKit documentation/demo
site. One package, one lockfile, no workspace boundary.

## Start here

- [README.md](README.md): installation and development.
- [AGENTS.md](AGENTS.md): current authoring rules and canonical examples.
- [CONTEXT.md](CONTEXT.md): Bond, part, capability, preset, portal and testing vocabulary.
- [API policy](docs/api/README.md): additive-first compatibility and frozen consumer checks.
- [Authoring recipe](docs/research/whiteboard-migration-recipe.md): building a family on the Kernel.

## Source map

| Path                                                                              | Responsibility                                                                 |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `src/lib/components/`                                                             | Component families: state classes, roots, parts, types and stories.            |
| [`src/lib/kernel/`](src/lib/kernel/README.md)                                     | `Kernel.element`, rendering, context and identity.                             |
| [`src/lib/authoring/`](src/lib/authoring/README.md)                               | Part prop types, identity helpers and motion.                                  |
| [`src/lib/capability/`](src/lib/capability/README.md)                             | Plain behavior-model factories.                                                |
| [`src/lib/preset/`](src/lib/preset/README.md)                                     | Presentation contracts, preset context and built-in keys.                      |
| [`src/lib/validation/`](src/lib/validation/README.md)                             | Standard Schema adapters and form-value paths.                                 |
| [`src/lib/components/overlay/popup/`](src/lib/components/overlay/popup/README.md) | Shared popup state and collection-item runtime.                                |
| `src/lib/public/`, `src/lib/index.ts`                                             | Published facades; `package.json` defines export paths.                        |
| `src/lib/runes/`, `attachments/`, `utils/`                                        | Consumer runes, DOM attachments and shared utilities.                          |
| `src/routes/`, `src/docs/`                                                        | Documentation site, examples and docs-only UI.                                 |
| `src/routes/api/`                                                                 | MCP endpoint; documentation is loaded in-process from build-time globs.        |
| `src/stories/`, `.storybook/`                                                     | Storybook configuration and stories.                                           |
| `src/lib/test/`, `e2e/`                                                           | Test-only Svelte fixtures, contracts, benchmarks and browser scenarios.        |
| `scripts/`                                                                        | Scaffolding, packaging/API checks, prop synchronization and benchmark runners. |
| [`bench/vs-shadcn/`](bench/vs-shadcn/README.md)                                   | Vendored comparison source and provenance.                                     |

Families import the Kernel seam directly, prop types from `authoring`, and behavior models from
`capability`. Shared state belongs to a plain Bond class. Presets supply presentation. Copy Button,
Card, Accordion or Popup/Dialog as appropriate; see `AGENTS.md` before changing an API.

## Development and verification

Commands are defined in [package.json](package.json); CI is in
[.github/workflows/ci.yml](.github/workflows/ci.yml).

| Command                                     | Checks or produces                                       |
| ------------------------------------------- | -------------------------------------------------------- |
| `bun install --frozen-lockfile`             | Reproducible dependencies.                               |
| `bun run check`                             | TypeScript and Svelte diagnostics.                       |
| `bun run lint`                              | Formatting, ESLint and strict docs-prop synchronization. |
| `bun run test:unit -- --run`                | Node and Chromium unit/contract tests.                   |
| `bun run test:e2e`                          | Playwright against the built site.                       |
| `bun run build`                             | SvelteKit site and Netlify adapter output.               |
| `bun run prepack`                           | Library package, publint and API contract comparison.    |
| `bun run check:consumer`                    | Unchanged consumers against the actual unpacked package. |
| `node scripts/check-consumer.mjs --minimum` | Built-package rehearsal at the declared Svelte minimum.  |
| `bun run storybook:build`                   | Storybook build.                                         |
| `bun run bench:ssr -- --no-gate`            | SSR fingerprint and machine-independent reporting.       |
| `bun run bench:growth`                      | Per-family mount-growth gates.                           |

For benchmark methodology and limits, see [performance guidance](src/lib/test/perf/README.md)
and the [growth harness](src/lib/test/perf/growth/README.md). Development/watch commands are
long-lived; launch them detached and stop them when finished.

## Documentation boundary

Keep API gate inputs, accepted architecture decisions, current authoring guidance and useful
subsystem READMEs in Git. ADRs retain historical decisions; their status sections and the current
API policy take precedence over superseded designs.

Raw benchmark evidence, exploratory plans and prototype notes remain local-only. Historical
references to those notes are supporting context, not prerequisites for building or contributing.
The authoring recipe remains tracked despite its historical `docs/research/` location.

## Generated and frozen files

- Do not edit `dist/`, `.svelte-kit/`, `build/`, `storybook-static/` or other generated output.
- Vendored benchmark source is refreshed through `scripts/fetch-shadcn.mjs`, not hand-edited.
- Never regenerate API baselines or rewrite frozen consumer fixtures to make a change pass.
- Update this map when source ownership, package boundaries or verification commands change.
