# Research index

Dated investigations and decisions. Status is copied from each report's own status line; "—" means
the report states none. Reports named in `AGENTS.md` are the ones still used as standing guidance.

| Report                                    | Subject                                               | Status                                                    |
| ----------------------------------------- | ----------------------------------------------------- | --------------------------------------------------------- |
| `whiteboard-migration-recipe.md`          | Migrating a family onto the redesigned Kernel         | — (standing guidance, `AGENTS.md`)                        |
| `whiteboard-2026-08.md`                   | What the runtime costs, and what to do about it       | — (standing guidance, `AGENTS.md`)                        |
| `perf-vs-shadcn-2026-08.md`               | Runtime performance against shadcn-svelte             | Phases 0–1 complete, fixes landed (standing, `AGENTS.md`) |
| `hydration-anchor-diet-2026-08.md`        | Hydration-anchor diet                                 | A1–A3, A6 implemented; A4/A5 decision-gated (standing)    |
| `virtualization-decision-2026-07.md`      | Virtualization decision gate                          | Delivered 2026-08-10 as a rune (standing)                 |
| `nesting-component-vs-snippet-2026-08.md` | Nested components vs nested module snippets           | Historical measurement, embodied by Kernel dispatch       |
| `docs-single-source-plan-2026-11.md`      | Docs, llms.txt and MCP from source                    | —                                                         |
| `kernel-specialization-2026-10.md`        | Kernel specialization                                 | —                                                         |
| `performance-plan-validation-2026-09.md`  | Performance plan: integrated validation               | —                                                         |
| `datagrid-row-record-2026-08.md`          | The DataGrid row stops being a Bond                   | —                                                         |
| `tree-node-cost-2026-08.md`               | What a tree node costs                                | —                                                         |
| `menu-item-atom-seam-2026-08.md`          | The menu-item regression, packet-vs-seam rule         | —                                                         |
| `on-demand-bond-init-2026-08.md`          | On-demand Bond / Atom / capability initialization     | —                                                         |
| `authoring-seam-consolidation-2026-08.md` | Authoring-seam consolidation and infrastructure reorg | —                                                         |
| `card-performance-2026-08.md`             | Why Card trails shadcn-svelte on SSR                  | —                                                         |
| `card-performance-options-2026-08.md`     | Making Card faster                                    | Recommendation report; no implementation                  |
| `presentation-path-perf-2026-08.md`       | Presentation-path perf pass                           | Historical; precedes Kernel-only authoring                |
| `root-renderer-slot-2026-08.md`           | The Root renderer slot                                | Removed                                                   |
| `direct-seam-consolidation.md`            | Consolidating the direct presentation seam            | Historical; superseded by Kernel-only authoring           |

`evidence/` holds raw measurements the reports cite; `shadcn-comparison/` holds the comparison app.
