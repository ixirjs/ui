/**
 * The named allowance for generic-lane parts.
 *
 * A part resolves through the kernel's static lane (L1: the exact attrs served by reference, zero
 * allocation per resolution) when its preset record is class-only and its `layer` — if any —
 * yields `undefined`. Dormant `variantProps` do not consume anything without a variant definition.
 * A preset record with `variants`/`compounds` or a layer that always yields resolves through the generic
 * branch (`docs/architecture/kernel-resolve.md` §3), where every resolution re-merges layers and,
 * for a Bond-bearing preset, reads the Bond. It is a real cost change, invisible in rendered
 * output — which is why this table exists and why a new one must be a deliberate, justified change.
 *
 * This table is the repository's verdict on every generic-lane part in the shipped library:
 * named, one verdict each, zero unjustified. `family-lane-audit.spec.ts` fails when a generic-lane
 * part is missing here, and fails again when an entry no longer matches reality (the allowance must
 * not grow into a place offenders can hide). The static majority is unlisted by design: it is the
 * baseline the benches measure, not an allowance.
 *
 * Buckets (see the doc's §3 for the full design rationale):
 *
 * - `preset.variants` — the record itself declares a `variant` dimension (button, alert, badge,
 *   toast): resolving the shipped styling API is reactive by design.
 * - `spec.layer` — only a layer that always yields (an object literal, a block body building
 *   state classes). The family preset-layer cascade — a root handing a sub-surface slot
 *   (`bond.props.presets?.body`, a `presetLayer` prop) — is a plain optional-slot read: unset, it
 *   keeps the static lane, and a consumer filling it is a runtime fact the audit does not see.
 * - Infra: `input/shared.ts` is a per-control hub whose lane is decided by each control's
 *   `instance` option and active preset. (A part with no preset key at all — `portal-host`,
 *   `portal-surface` — has no record to serve statically and is outside the audit's scope.)
 *
 * `<name>` in a `preset` key is the normalized form of a template-literal family key
 * (`preset: \`${bond.name}.body\``): the popup families share parts across Dialog/PopoverDialog,
 * so the record key is family-dynamic. The audit cannot look such a record up statically, so a
 * `<name>.*` part never carries a `preset.variants` cause; shipped family records are class-only,
 * so nothing is lost in practice.
 *
 * `ref` points at where the justification lives: a docs file (optionally `#section`), or a code
 * file carrying a `lane-justification:` marker comment. `family-lane-audit.spec.ts` verifies the
 * ref resolves; code refs are content-anchored (the audit greps the file for the marker), so a ref
 * never goes stale when an edit above the comment shifts its line number — that line-shift churn
 * used to bite the triage four times across the portal review rounds.
 */
export type LaneTriageVerdict = 'justified' | 'unjustified';

export type LaneTriageEntry = {
	/** Relative path from `src/lib`, RENDER_MACHINERY-style: `switch/switch.svelte`. */
	part: string;
	/** The preset slot that call resolves. Must match the classifier's key for that part. */
	preset: string;
	verdict: LaneTriageVerdict;
	/** `path:line` of a code comment explaining the lane, or a docs file (optionally `#section`).
	 * Code refs carry no line: the audit greps the file for a `lane-justification:` marker, so an
	 * edit above the justification cannot stale the ref. */
	ref: string;
	/** One-line why — the sentence a reviewer reads first. */
	note: string;
};

const CASCADE = 'docs/architecture/kernel-resolve.md#3';
const VARIANTS = 'docs/architecture/kernel-resolve.md#3';
const SHARED_CONTROL_JUSTIFICATION = 'components/input/shared.ts';

export const LANE_TRIAGE: LaneTriageEntry[] = [
	// ── always-on layers (spec.layer): the thunk builds a layer every resolve ─────────────────
	// Not an optional slot read, so it never yields `undefined` and the static lane cannot serve
	// the part. An unset family slot (`bond.props.presets?.x`) is not listed: it keeps the static
	// lane until a consumer fills it.
	{
		part: 'stepper/step/recipes.ts',
		preset: 'stepper.step.indicator',
		verdict: 'justified',
		ref: CASCADE,
		note: 'state-dependent layer object (open/disabled/current classes)'
	},
	{
		part: 'stepper/step/recipes.ts',
		preset: 'stepper.step.separator',
		verdict: 'justified',
		ref: CASCADE,
		note: 'state-dependent layer object (open/disabled classes)'
	},
	{
		part: 'tabs/tab/recipes.svelte.ts',
		preset: 'tab.header',
		verdict: 'justified',
		ref: CASCADE,
		note: 'state-dependent layer (active/disabled, presets?.header); static while unthemed, inactive and enabled'
	},

	// ── Bond-driven effective variants on a record that declares variants ─────────────────────
	{
		part: 'alert/recipes.svelte.ts',
		preset: 'alert',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'variantProps from Bond (disabled) on a record that also declares variants'
	},

	// ── Record-carried variant dimensions (preset.variants) ──────────────────────────────────
	{
		part: 'badge/recipes.ts',
		preset: 'badge',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'shipped record declares a variant dimension — reactive by design'
	},
	{
		part: 'button/recipes.ts',
		preset: 'button',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'shipped record declares variant + size dimensions — reactive by design'
	},
	{
		part: 'toast/recipes.svelte.ts',
		preset: 'toast',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'shipped record declares a variant dimension — reactive by design'
	},

	// ── Infra and shared hubs ────────────────────────────────────────────────────────────────
	{
		part: 'input/shared.ts',
		preset: '<none>',
		verdict: 'justified',
		ref: SHARED_CONTROL_JUSTIFICATION,
		note: 'per-control hub: each control decides its lane via its instance layer and active preset'
	}
];
