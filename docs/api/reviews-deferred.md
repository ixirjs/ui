# Deferred API review entries

Draft review entries for the deferred plan items (Steps 3, 8 and the Step 9 lifecycle
decision), so they can be merged into `reviews.json` in one pass once the other workstream's
`reviews.json`/`member-review.md` edits land.

Format and validation follow `scripts/api-contract.mjs` exactly: `unreviewed()` accepts an entry
only when `before === fingerprint(baseline[section][name])` and
`after === fingerprint(candidate[section][name])` — both hashes must match a **real build**, so an
`after` hash is meaningless until the change it describes has been executed and packaged.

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

Optional cleanliness: `docs/api/reviews.json` entries 1-2 cover a Svelte 5.46.4 fix in the same
file (`element-branches.svelte.d.ts`); they are unrelated and stay.

## 2. Step 3 — element re-home behind a facade — **pending after-hashes**

Moving `src/lib/components/element` → `src/lib/kernel/element` behind a facade preserves the
published subpath `@ixirjs/ui/components/element` (package exports `./components/*` →
`dist/public/components/*`), so the diff is declaration **provenance**, not surface shape. The
`before` hashes below are final (frozen baseline). Each `after` hash must be re-measured from the
move's actual build — the move's design (shim `index.d.ts` re-export vs. direct barrel) decides
which keys actually change and which new `dist/kernel/element/*` keys appear. Only reachable files
are fingerprinted: unreachable implementation files (`class.d.ts`, `motion-host.d.ts`) move for
free and take no entries.

Expected keys and their frozen before-hashes:

| Key                                                                   | before                                                             |
| --------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `surfaces:./components/element`                                       | `8e24cf73d42f43746e7862137880d2dd841d5fc7c43040647f757ba5adb6bc3e` |
| `declarations:dist/components/element/html-element.svelte.d.ts`       | `27866c2fa169a904ece7af27e0857ed47cca205104edc347b9740402295dcb20` |
| `declarations:dist/components/element/index.d.ts`                     | `123b7958a71e3c68dc55adbd5c0bb5c7afd4a3c3ba0e31620462f9a75bf6ba37` |
| `declarations:dist/components/element/motion.svelte.d.ts`             | `fd0bcee1fcc529f1f48c40a7303b3818d12e85b4bdaef5ccc1aa49f6f672edc2` |
| `declarations:dist/components/element/svg-element.svelte.d.ts`        | `8ef35d6e2298484ff1954e63d360f0907b4a388f90427a84b34e2a0588e6be01` |
| `declarations:dist/components/element/types.d.ts`                     | `77198912e878e424ec4df1cc8950018ae11ec680d27910ef058ada672c0f0c05` |
| `declarations:dist/components/element/use-element-motion.svelte.d.ts` | `92422838b326f29b2e4af4e247d85926438e50746f8df812c7434d3f083eba4c` |
| `declarations:dist/public/components/element.d.ts`                    | `887ef0fc3b9d94001f6f23c460ed1df813df710f0d59ada9f0b96d4c9792166f` |

New reachable files (e.g. `dist/kernel/element/*.d.ts`) use
`a4d0f0eb87fed960b9f1819efda1cd7935b4f665fdd3872149260986d11e96da` as `before` — that is
`fingerprint('<absent>')`, the hash the gate computes for a key missing from the baseline.

After-hash measurement recipe (per key, after executing the move and `bun run package:build`):

```sh
node --input-type=module -e "
import { readFileSync } from 'node:fs';
const m = await import('./scripts/api-contract.mjs');
const baseline = JSON.parse(readFileSync('./docs/api/current-baseline.json', 'utf8'));
const candidate = m.inspectPackage();
const k = 'dist/…';  // the key under review
console.log('before', m.fingerprint(baseline.declarations[k]));
console.log('after ', m.fingerprint(candidate.declarations[k]));
"
```

Evidence (`checks`) for each entry: the facade's compatibility spec (`scripts/check-consumer.mjs`,
`src/lib/test/compatibility/consumer.test.svelte`) plus the element-renderer specs
(`src/lib/test/contracts/anchor-budget.spec.ts`, the element SSR/render specs exercised by the
suite). The facade must keep `HtmlElement`, `SvgElement`, `scaleFade` and the exported prop types
assignable with identical rendering.

## 3. Step 8 — overlay regimes/test runtimes — **no entries yet**

Nothing is scoped or changed, so there is nothing to review. When the cleanup is designed, compute
the diff with the same pipeline and add entries only for keys the baseline actually contains.
Present evidence says every overlay-family spec already runs in chromium and none imports
`esm-env` — if the cleanup stays test-side, it may produce **zero** baseline diff and need no
entries at all.

## Merge recipe

1. Wait for the other workstream's `reviews.json`/`member-review.md` edits to land (committed),
   then append entry 1 exactly as written.
2. Execute the trio deletion per the receipts above.
3. For Step 3, execute the move, measure every `after` hash, fill the template entries, append.
4. `bun run check:api` must print `57 entries, 534 reachable declaration files` and exit 0;
   `bun run check`, `bun run test:unit` and `bun run lint` must stay green (baseline
   188 files / 958 tests as of 2026-09-20).
