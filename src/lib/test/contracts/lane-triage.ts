/**
 * The named allowance for generic-lane parts.
 *
 * A part resolves through the kernel's static lane (L1: the exact attrs served by reference, zero
 * allocation per resolution) when its preset record is class-only, the part declares no
 * `variantProps`, and its `layer` — if any — yields `undefined`. Anything that trips those
 * preconditions — a preset record with `variants`/`compounds`, a layer that always yields, a part
 * `variantProps` — resolves through the generic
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
 * - `spec.variantProps` — Bond state mapped to effective variant values
 *   (`variantProps: () => bondProps`).
 * - Infra: `input/shared.ts` is a per-control hub whose lane is decided by each control's
 *   `variantProps`/`instance` options. (A part with no preset key at all — `portal-host`,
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
		part: 'stepper/step/step-indicator.svelte',
		preset: 'stepper.step.indicator',
		verdict: 'justified',
		ref: CASCADE,
		note: 'state-dependent layer object (open/disabled/current classes)'
	},
	{
		part: 'stepper/step/step-separator.svelte',
		preset: 'stepper.step.separator',
		verdict: 'justified',
		ref: CASCADE,
		note: 'state-dependent layer object (open/disabled classes)'
	},
	{
		part: 'tabs/tab/tab-header.svelte',
		preset: 'tab.header',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.header) — layer reads the Bond'
	},

	// ── Bond-driven effective variants (spec.variantProps): Bond state → variant selectors ────
	{
		part: 'alert/alert-root.svelte',
		preset: 'alert',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'variantProps from Bond (disabled) on a record that also declares variants'
	},
	{
		part: 'collapsible/collapsible-root.svelte',
		preset: 'collapsible',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'variantProps (open, disabled) drive effective variants from the Bond'
	},
	{
		part: 'form/field/field-root.svelte',
		preset: 'field',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'variantProps (disabled/readonly/required) from the Bond, plus the presets?.root layer'
	},
	{
		part: 'input/input-root.svelte',
		preset: 'input',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'variantProps (value/checked/files) from the Bond, plus the presets?.root layer'
	},
	{
		part: 'pagination/pagination-root.svelte',
		preset: 'pagination',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'variantProps (bondProps) drive effective variants from the Bond'
	},
	{
		part: 'scrollable/scrollable-root.svelte',
		preset: 'scrollable',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'variantProps (disabled/open) plus a family preset-layer slot'
	},
	{
		part: 'stack/stack-root.svelte',
		preset: 'stack.root',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'variantProps (bondProps) drive effective variants from the Bond'
	},
	{
		part: 'stepper/stepper-root.svelte',
		preset: 'stepper',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'variantProps (bondProps) drive effective variants from the Bond'
	},
	{
		part: 'switch/switch.svelte',
		preset: 'switch.thumb',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'variantProps (checked) plus a family preset-layer slot'
	},
	{
		part: 'tabs/tabs-root.svelte',
		preset: 'tabs',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'variantProps (bondProps) plus a family preset-layer slot'
	},
	{
		part: 'tree/tree-root.svelte',
		preset: 'tree',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'variantProps (open/disabled) plus a family preset-layer slot'
	},

	// ── Record-carried variant dimensions (preset.variants) ──────────────────────────────────
	{
		part: 'badge/badge.svelte',
		preset: 'badge',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'shipped record declares a variant dimension — reactive by design'
	},
	{
		part: 'button/button.svelte',
		preset: 'button',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'shipped record declares variant + size dimensions — reactive by design'
	},
	{
		part: 'toast/toast-root.svelte',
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
		note: 'per-control hub: each control decides its lane via variantProps/instance options'
	}
];
