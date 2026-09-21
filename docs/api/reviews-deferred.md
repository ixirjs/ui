# Deferred API review entries

Draft review entries for the deferred plan items (Steps 3, 8 and the Step 9 lifecycle
decision), so they can be merged into `reviews.json` in one pass once the other workstream's
`reviews.json`/`member-review.md` edits land. Step 8 and Step 10 are closed as records here —
neither produced baseline diffs, so neither adds review entries.

Format and validation follow `scripts/api-contract.mjs` exactly: `unreviewed()` accepts an entry
only when `before === fingerprint(baseline[section][name])` and
`after === fingerprint(candidate[section][name])` — both hashes must match a **real build**, so an
`after` hash is meaningless until the change it describes has been executed and packaged. Every hash
below was measured from the actual packaged build (`svelte-kit sync && svelte-package`) with the
described change applied, via the api-contract pipeline.

## 1. Lifecycle trio retirement — **merge-ready (measured)**

Delete `runLifecycle`, `isLifecycleKey` and `hasMintedLifecycleKeys` from
`src/lib/kernel/render/lifecycle.svelte.ts`. Zero production callers (the redesigned Kernel wires
lifecycle through its own `oninit`/`onmount`/`ondestroy` props; the trio's only references are its
own specs and the dormant `root-identity-audit` whitelist), no published-surface re-export, and
the diff is exactly **one** baseline key (verified by running the gate against the change).

Append verbatim to `docs/api/reviews.json`:

```json
{
	"key": "declarations:dist/kernel/render/lifecycle.svelte.d.ts",
	"before": "bee6d6f5f9576dbcffbf5530a5ce4ce50a796686bd48eab89dd0b24e24faa238",
	"after": "4f2ea83c0c0967a3ed8e152aaf653eeb56642c969a0ff2b6231af3b210667065",
	"reason": "Retire the lifecycle trio runLifecycle, isLifecycleKey and hasMintedLifecycleKeys from kernel/render/lifecycle.svelte — dead across the whole redesigned Kernel: zero production callers (the Kernel wires lifecycle through its own oninit/onmount/ondestroy props; only the trio's own specs and the root-identity audit whitelist reference them), never re-exported on the published surface, and step 9's earlier retirement (b53507e7) already removed the last browser-fast-path consumer of this file's snapshot pattern. The module's remaining surface (createLifecycleKey, lifecycleType, getLifecycleProps, LifecycleAttachment, LifecycleKey, LifecycleProps) is unchanged; hasMintedKeys, runCleanups and the untrack import die with their only caller. Measured 2026-09-20 by executing the deletion and fingerprinting the packaged build with the api-contract pipeline; the gate diff at that state is exactly this declaration key, no surfaces or exports ripple.",
	"checks": [
		"src/lib/test/contracts/root-identity-audit.spec.ts",
		"src/lib/kernel/render/lifecycle.svelte.spec.ts",
		"scripts/check-consumer.mjs"
	]
}
```

Execution receipts for the real pass (the measurement above applied these edits, then reverted):

- `lifecycle.svelte.ts` — drop `import { untrack } from 'svelte'`; drop the
  `hasMintedLifecycleKeys` alias and its doc comment (internal `hasMintedKeys` stays —
  `getLifecycleProps` needs it); drop `isLifecycleKey`; drop `runLifecycle` and the now-orphan
  `runCleanups`.
- `lifecycle.svelte.spec.ts` — drop the three tests for the retired functions.
- `lifecycle-ssr.spec.ts` — its entire subject is `runLifecycle`; delete the file.
- `root-identity-audit.spec.ts` — prune `isLifecycleKey` and `runLifecycle` from the
  `NON_BINDING_EXPORTS` whitelist.

## 2. Step 3 — element re-home behind a facade — **merge-ready (measured, source executed)**

`src/lib/components/element/*` moved to `src/lib/kernel/element/*`, with
`src/lib/components/element/index.ts` kept as a facade (`export * from '$ixirjs/ui/kernel/element'`)
so the published subpath `@ixirjs/ui/components/element` — and the families that consume
`stopMotion` through it — stay put. The diff is declaration **provenance**: the moved files vanish
from `dist/components/element/` and reappear byte-identical in `dist/kernel/element/` (their d.ts
hashes are unchanged; `a4d0f0eb…` is `fingerprint('<absent>')`, the hash the gate computes for a
key missing from the baseline). The six vanished keys take `after = '<absent>'`; the seven new
kernel keys take `before = '<absent>'`. `motion-host.d.ts` becomes a new REACHABLE declaration
because the facade index re-exports `stopMotion`.

Measured 2026-09-20 from the executed move. Append verbatim to `docs/api/reviews.json`:

```json
[
	{
		"key": "surfaces:.",
		"before": "9bbca20f4ec4152e1406eb803207c8ce5075877567133c78c095a70706e9c74f",
		"after": "a7565b7f21e0cb59df2fa05fd144a8e862e9bf7a8921ba6aada7c7006d64e9d2",
		"reason": "Step 3 element re-home: all 15 element type provenances on the root surface move from dist/components/element/* to dist/kernel/element/*. Names, arity and compatibility are unchanged — pure provenance.",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "surfaces:./components/element",
		"before": "8e24cf73d42f43746e7862137880d2dd841d5fc7c43040647f757ba5adb6bc3e",
		"after": "3dabdbfbd44231eb054fb957b924e858b3ffb236741b54c19698c041a0b10e01",
		"reason": "Step 3 element re-home: export provenance of the 19-file `@ixirjs/ui/components/element` surface moves to kernel/element declarations. The facade keeps the same name set; the published barrel stays hand-curated (HtmlElement, SvgElement, scaleFade, ScaleFadeParams, the type set).",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "declarations:dist/components/element/html-element.svelte.d.ts",
		"before": "27866c2fa169a904ece7af27e0857ed47cca205104edc347b9740402295dcb20",
		"after": "a4d0f0eb87fed960b9f1819efda1cd7935b4f665fdd3872149260986d11e96da",
		"reason": "Step 3 element re-home: file moved intact to dist/kernel/element/html-element.svelte.d.ts (same content hash there). This key is the deletion side.",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "declarations:dist/components/element/motion.svelte.d.ts",
		"before": "fd0bcee1fcc529f1f48c40a7303b3818d12e85b4bdaef5ccc1aa49f6f672edc2",
		"after": "a4d0f0eb87fed960b9f1819efda1cd7935b4f665fdd3872149260986d11e96da",
		"reason": "Step 3 element re-home: deletion side — reappears byte-identical in kernel/element.",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "declarations:dist/components/element/svg-element.svelte.d.ts",
		"before": "8ef35d6e2298484ff1954e63d360f0907b4a388f90427a84b34e2a0588e6be01",
		"after": "a4d0f0eb87fed960b9f1819efda1cd7935b4f665fdd3872149260986d11e96da",
		"reason": "Step 3 element re-home: deletion side — reappears byte-identical in kernel/element.",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "declarations:dist/components/element/types.d.ts",
		"before": "77198912e878e424ec4df1cc8950018ae11ec680d27910ef058ada672c0f0c05",
		"after": "a4d0f0eb87fed960b9f1819efda1cd7935b4f665fdd3872149260986d11e96da",
		"reason": "Step 3 element re-home: deletion side — reappears byte-identical in kernel/element.",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "declarations:dist/components/element/use-element-motion.svelte.d.ts",
		"before": "92422838b326f29b2e4af4e247d85926438e50746f8df812c7434d3f083eba4c",
		"after": "a4d0f0eb87fed960b9f1819efda1cd7935b4f665fdd3872149260986d11e96da",
		"reason": "Step 3 element re-home: deletion side — reappears byte-identical in kernel/element.",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "declarations:dist/components/element/index.d.ts",
		"before": "123b7958a71e3c68dc55adbd5c0bb5c7afd4a3c3ba0e31620462f9a75bf6ba37",
		"after": "40119b4c0b2af68c2406757ee253ebfc78abc864a7a397d258bcc9165e379d1a",
		"reason": "Step 3 element re-home: the components/element barrel is now a one-line facade re-exporting dist/kernel/element; its declaration content changes to the kernel path (and gains stopMotion). Public surface unchanged.",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "declarations:dist/kernel/element/html-element.svelte.d.ts",
		"before": "a4d0f0eb87fed960b9f1819efda1cd7935b4f665fdd3872149260986d11e96da",
		"after": "27866c2fa169a904ece7af27e0857ed47cca205104edc347b9740402295dcb20",
		"reason": "Step 3 element re-home: new reachable declaration — the moved HtmlElement, byte-identical to its pre-move content (same hash as the old components/element file).",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "declarations:dist/kernel/element/index.d.ts",
		"before": "a4d0f0eb87fed960b9f1819efda1cd7935b4f665fdd3872149260986d11e96da",
		"after": "9ef3e5cb31e65c2b821e278afc796cdd93ae3b63fa57b75da0d0c8af9944a63e",
		"reason": "Step 3 element re-home: the new kernel/element barrel (HtmlElement, SvgElement, types, scaleFade, stopMotion).",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "declarations:dist/kernel/element/motion-host.d.ts",
		"before": "a4d0f0eb87fed960b9f1819efda1cd7935b4f665fdd3872149260986d11e96da",
		"after": "d60f4f0b976f439f8d4f34f90c99c3f8c72c2c1eba413c7a28c58b2ed5e92c33",
		"reason": "Step 3 element re-home: stopMotion's module becomes reachable for the first time (the facade re-exports it). Unreachable at its old location, so there is no deletion side to mirror.",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "declarations:dist/kernel/element/motion.svelte.d.ts",
		"before": "a4d0f0eb87fed960b9f1819efda1cd7935b4f665fdd3872149260986d11e96da",
		"after": "fd0bcee1fcc529f1f48c40a7303b3818d12e85b4bdaef5ccc1aa49f6f672edc2",
		"reason": "Step 3 element re-home: scaleFade's module, byte-identical to its pre-move content.",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "declarations:dist/kernel/element/svg-element.svelte.d.ts",
		"before": "a4d0f0eb87fed960b9f1819efda1cd7935b4f665fdd3872149260986d11e96da",
		"after": "8ef35d6e2298484ff1954e63d360f0907b4a388f90427a84b34e2a0588e6be01",
		"reason": "Step 3 element re-home: the moved SvgElement, byte-identical.",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "declarations:dist/kernel/element/types.d.ts",
		"before": "a4d0f0eb87fed960b9f1819efda1cd7935b4f665fdd3872149260986d11e96da",
		"after": "77198912e878e424ec4df1cc8950018ae11ec680d27910ef058ada672c0f0c05",
		"reason": "Step 3 element re-home: the moved element prop types, byte-identical.",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "declarations:dist/kernel/element/use-element-motion.svelte.d.ts",
		"before": "a4d0f0eb87fed960b9f1819efda1cd7935b4f665fdd3872149260986d11e96da",
		"after": "92422838b326f29b2e4af4e247d85926438e50746f8df812c7434d3f083eba4c",
		"reason": "Step 3 element re-home: the moved useElementMotion, byte-identical.",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "declarations:dist/kernel/kernel.svelte.d.ts",
		"before": "ff9a4ed7256978e63e1cee84eef6389d3c14bfec17d32259993b36437dc22c98",
		"after": "743e17b6c1c1339a203261d7104ee6a17049baa964f52f55f68826f9d3363239",
		"reason": "Step 3 element re-home: the Kernel's HtmlElement/useElementMotion imports re-point at kernel/element. Composite key — the same candidate also carries the overlay workstream's `persistent` ElementSpec addition, so this terminal entry absorbs both deltas against the frozen baseline.",
		"checks": [
			"docs/api/member-review.md",
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "declarations:dist/kernel/render/element-branches.svelte.d.ts",
		"before": "6bc6e1bcc851f2569b588bfb59ff7068f6dee111a17e1302c1ddd9bfd1f03998",
		"after": "cfb70be3f20f2653e3745cc3e48c2ac3793c354db61902689983038544c1450d",
		"reason": "Step 3 element re-home: element-branches' ElementMotion type import re-points at kernel/element. This is the terminal state of a chained key — the earlier review (before 6bc6e1bc, after 1496df1a, the Svelte 5.46.4 alias fix) describes the pre-re-home candidate; this entry absorbs both changes and becomes the matching one.",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "declarations:dist/kernel/types.d.ts",
		"before": "3746381f4a00ff2ee0f9f185c161c640ca44b8d24e3d8cef14c4b416957b52c7",
		"after": "58d50f45b84869b12568ba9647cf223dfb65a3bf606b6bda22604d9e6718d8aa",
		"reason": "Step 3 element re-home: kernel/types re-exports HtmlElementTagName/ElementType from kernel/element instead of the components/element facade.",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	},
	{
		"key": "declarations:dist/public/components/element.d.ts",
		"before": "887ef0fc3b9d94001f6f23c460ed1df813df710f0d59ada9f0b96d4c9792166f",
		"after": "548b027fae161a12765554c123d985a399c3fae684b556db6cfcd9efde5b1efd",
		"reason": "Step 3 element re-home: the published barrel's `export type *` re-points at kernel/element/types. Published name set unchanged.",
		"checks": [
			"scripts/check-consumer.mjs",
			"src/lib/test/contracts/kernel-authoring-audit.spec.ts",
			"docs/api/reviews-deferred.md"
		]
	}
]
```

Kernel-side execution receipts (applied, staged, verified): `git mv` of the ten source files, the
specs and the story into `src/lib/kernel/element/`; new `kernel/element/index.ts` barrel; the
`components/element/index.ts` facade; the four family consumers (collapsible ×2, tree ×2) and the
`public/components/element.ts` type re-export re-pointed; `kernel/kernel.svelte.ts`,
`kernel/element-render.svelte`, `kernel/render/element-branches.svelte`, `kernel/types.ts`
re-pointed; the two colocated specs, the motion-ownership spec and the popup prototype spec
re-pointed; the probe fixture moved to `src/lib/test/kernel/element/`; the audit
`kernel-authoring-audit.spec.ts` `RENDER_MACHINERY` now names `element/index.ts` (the other five
controls unchanged) and the eslint render-machinery `ignores` lost the two moved leaves. Gate
receipts: `bun run check` 0 errors, `bun run lint` clean, `bun run test:unit -- --run` 188 files /
958 tests (baseline count), and the api-contract diff is exactly the 19 keys above (the overlay
workstream's `authoring/index.d.ts`, `components/overlay/popup/types.d.ts` and
`components/popover/types.d.ts` deltas are theirs and already covered by their entries).

## 3. Step 8 — overlay regimes/test runtimes — **closed: no-op (verified 2026-09-20)**

Investigated read-only under the investigate-then-propose gate and signed off as a no-op: the
overlay-family test regimes are already correct, so no code or test-runtime change is warranted and
no review entries are needed. Verification receipts:

- The regime machine (`vitest.config.ts`) splits tests into two projects: **client** runs
  `src/**/*.svelte.{test,spec}.{js,ts}` in browser/chromium; **server** runs everything else
  (`*.{test,spec}.{js,ts}` non-svelte, `scripts/**/*.spec.mjs`) in node.
- **Every overlay-family spec runs in chromium.** All 48 spec files across popover,
  dropdown-menu, tooltip, context-menu, select, combobox, date-picker, dialog, popover-dialog,
  drawer and `overlay/popup` end in `.svelte.spec.ts`, which lands them all in the client
  project — atoms, callbacks, focus, interactions, screenshots and
  `overlay/popup/defaults.svelte.spec.ts` alike.
- **No spec imports `esm-env`, and there are no environment annotations.** `grep -rl esm-env src/`
  hits only production components and the kernel layer (`kernel/presentation-ssr.spec.ts` is a
  kernel-layer, not an overlay, spec); zero `@vitest-environment` doc-comments and zero
  `vi.mock('esm-env')` anywhere in `src/`.
- **The only node-run specs that touch overlays are deliberate SSR-fidelity gates**: the menu
  wrapper ratchet `test/contracts/menu-ssr.spec.ts`, the per-family snapshots
  `test/contracts/family-ssr.spec.ts` (popover, calendar, scrollable), and the canonical popup
  identities in `test/prototypes/popup/popup.spec.ts`. All three render with `svelte/server` and
  assert server-emitted HTML — they belong in node by construction; moving them to chromium would
  be wrong.
- **The production `esm-env` imports are server-safe branches, not regime leaks.** The popover and
  dropdown-menu triggers gate a client-only device probe behind `BROWSER && …`;
  `popover/strategies/floating.svelte`, the portal `bond`/`teleport` and `accordion-root` gate
  warnings and microtask scheduling behind `DEV`/`BROWSER`. Each resolves correctly per regime:
  chromium specs exercise the client path, node SSR gates assert the emitted HTML.

Conclusion: the regime split is already correct; zero baseline diff, so there are no keys to review
and `reviews.json` needs no Step 8 entries. Step closed without any edit to the API surface
(`bun run check:api` unaffected).

## 4. Step 10 — packaging: dist hygiene + pack gate — **closed (verified 2026-09-21)**

Investigated under the plan's own framing ("audit package.json exports/dist/tarball and propose a
concrete packaging scope with gates") and signed off as scope A + B. No review entries: the change
is packaging machinery only and the api-contract diff stayed zero. Audit findings and execution
receipts:

- **Published tarball was already clean.** `npm pack --dry-run` (prepack runs) lists 1,184
  entries, **0** spec/test/stories/screenshots entries, only `dist/` + LICENSE/README/package.json;
  publint "All good!"; api-contract runs green inside prepack. The pack-time `files` negation list
  was the only thing keeping test artifacts out.
- **dist on disk was polluted by the build.** The installed `@sveltejs/package@2.5.7` `walk()` has
  no filter hook — it emits every file under `src/lib`, including colocated `*.spec.*` (369 files),
  `*.test.*` (388), `stories/*` (110), `__screenshots__/**` (PNG trees) and the whole
  `src/lib/test` tree (2.7 MB), leaving a 9.9 MB dist of which roughly half was build-only.
- **Scope A — pack gate.** New `scripts/check-pack.mjs` + `bun run check:pack`, wired into
  `prepack` after api-contract. Runs `npm pack --dry-run --json --ignore-scripts` (so prepack does
  not recurse) and asserts: zero forbidden artifact entries; entry count ≤ 1250, packed ≤ 450 KB,
  unpacked ≤ 1.9 MB (ratcheted from the measured 1,184 / 385 KB / 1.5 MB); every exports-map target
  resolves into the tarball — the `./components/*` wildcard exercised against the actual built
  `dist/public/components` surface, not guessed family names; no unexpected non-dist entries.
- **Scope B — dist hygiene.** New `scripts/prune-dist.mjs` wired into `package:build` after
  svelte-package: removes test/spec/story/screenshot artifacts (pattern set kept in lockstep with
  the `files` list) plus empty dirs. Measured: 362 artifacts, dist 3,230 KiB → 1,497 KiB of real
  file bytes. The `files` negations stay as belt-and-suspenders.
- **Gates at the terminal state:** `check:api` 57 entries / 536 reachable declaration files, exit 0
  (pruned files are unreachable — zero baseline diff); `check` 0/0; `lint` clean; `test:unit`
  187 files / 950 tests; end-to-end `npm pack --dry-run` (prepack chain incl. `check-pack`) exits 0
  at 1,184 entries — no recursion, same filtered file set as before the prune.

Since the reachable declaration set and every published surface are unchanged, `reviews.json` needs
no Step 10 entries.

## Merge recipe

1. When the other workstream's `reviews.json`/`member-review.md` edits land (committed), append the
   Step 3 array and the lifecycle entry exactly as written.
2. For lifecycle: execute the trio deletion per its receipts. For Step 3: the source is already
   executed and staged — no further work.
3. `bun run check:api` must print `57 entries, 536 reachable declaration files` and exit 0
   (the earlier prediction of 534 was under-counted: the move nets −5 `components/element`
   declarations — the five moved files, with `index` staying as the facade — and +7 under
   `kernel/element`, where `motion-host.d.ts` becomes newly reachable via the facade's
   `stopMotion`); `bun run check`, `bun run lint` and `bun run test:unit` must stay green
   (188 files / 958 tests before the lifecycle trio deletion; 187 files / 950 tests after).
