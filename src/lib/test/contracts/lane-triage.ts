/**
 * The named allowance for generic-lane parts.
 *
 * A part resolves through the kernel's static lane (L1: the exact attrs served by reference, zero
 * allocation per resolution) when its preset record is class-only AND the part declares no `layer`
 * and no `variantProps`. Anything that trips those preconditions — a preset record with
 * `variants`/`compounds`, a part `layer`, a part `variantProps` — resolves through the generic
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
 * - `spec.layer` — the family preset-layer cascade: a root hands a sub-surface slot
 *   (`bond.props.presets?.body`, a `presetLayer` prop, a `bond.name`-selected overlay module).
 *   The layer thunk reads family state, so the static lane cannot serve it by reference.
 * - `spec.variantProps` — Bond state mapped to effective variant values
 *   (`variantProps: () => bondProps`).
 * - Infra: `portal-host`/`portal-surface` own no preset slot (a layer arrives with the outer
 *   part's prop packet); `input/shared.ts` is a per-control hub whose lane is decided by each
 *   control's `variantProps`/`instance` options.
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
const PORTAL_HOST_JUSTIFICATION = 'components/portal/instance/portal-host.svelte';
const PORTAL_SURFACE_JUSTIFICATION = 'components/portal/surface/portal-surface.svelte';
const SHARED_CONTROL_JUSTIFICATION = 'components/input/shared.ts';

export const LANE_TRIAGE: LaneTriageEntry[] = [
	// ── family preset-layer cascade (spec.layer): a root hands a sub-surface slot ────────────
	// The layer thunk reads family state (`bond.props.presets?.x` / `presetLayer`), so the static
	// lane cannot serve it by reference. This is the design, not an accident.
	{
		part: 'accordion/accordion-root.svelte',
		preset: 'accordion',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.root) — layer reads the Bond'
	},
	{
		part: 'accordion/item/accordion-item-body.svelte',
		preset: 'accordion.item.body',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.body) — layer reads the Bond'
	},
	{
		part: 'accordion/item/accordion-item-header.svelte',
		preset: 'accordion.item.header',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.header) — layer reads the Bond'
	},
	{
		part: 'accordion/item/accordion-item-root.svelte',
		preset: 'accordion.item',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.root) — layer reads the Bond'
	},
	{
		part: 'calendar/calendar-body.svelte',
		preset: 'calendar.body',
		verdict: 'justified',
		ref: CASCADE,
		note: 'consumer presetLayer prop — layer is the composition-root slot'
	},
	{
		part: 'calendar/calendar-day.svelte',
		preset: 'calendar.day',
		verdict: 'justified',
		ref: CASCADE,
		note: 'consumer presetLayer prop — layer is the composition-root slot'
	},
	{
		part: 'calendar/calendar-header.svelte',
		preset: 'calendar.header',
		verdict: 'justified',
		ref: CASCADE,
		note: 'consumer presetLayer prop — layer is the composition-root slot'
	},
	{
		part: 'checkbox/checkbox.svelte',
		preset: 'checkbox.indeterminate',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.indeterminate) — layer reads root props'
	},
	{
		part: 'checkbox/checkbox.svelte',
		preset: 'checkbox.checkmark',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.checkmark) — layer reads root props'
	},
	{
		part: 'date-picker/date-picker-header.svelte',
		preset: 'datepicker.header',
		verdict: 'justified',
		ref: CASCADE,
		note: 'consumer presetLayer prop — layer is the composition-root slot'
	},
	{
		part: 'date-picker/date-picker-months.svelte',
		preset: 'datepicker.months',
		verdict: 'justified',
		ref: CASCADE,
		note: 'consumer presetLayer prop — layer is the composition-root slot'
	},
	{
		part: 'date-picker/date-picker-trigger.svelte',
		preset: 'datepicker.trigger',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.trigger) plus restProps preset'
	},
	{
		part: 'date-picker/date-picker-years.svelte',
		preset: 'datepicker.years',
		verdict: 'justified',
		ref: CASCADE,
		note: 'consumer presetLayer prop — layer is the composition-root slot'
	},
	{
		part: 'dialog/dialog-body.svelte',
		preset: '<name>.body',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.body); bond.name chooses the preset module'
	},
	{
		part: 'dialog/dialog-close.svelte',
		preset: '<name>.close',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.closeButton); bond.name chooses the module'
	},
	{
		part: 'dialog/dialog-description.svelte',
		preset: '<name>.description',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.description); bond.name chooses the module'
	},
	{
		part: 'dialog/dialog-footer.svelte',
		preset: '<name>.footer',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.footer); bond.name chooses the module'
	},
	{
		part: 'dialog/dialog-header.svelte',
		preset: '<name>.header',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.header); bond.name chooses the module'
	},
	{
		part: 'dialog/dialog-title.svelte',
		preset: '<name>.title',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.title); bond.name chooses the module'
	},
	{
		part: 'drawer/drawer-backdrop.svelte',
		preset: 'drawer.backdrop',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.backdrop) — layer reads the Bond'
	},
	{
		part: 'drawer/drawer-body.svelte',
		preset: 'drawer.body',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.body) — layer reads the Bond'
	},
	{
		part: 'drawer/drawer-content.svelte',
		preset: 'drawer.content',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.content) — layer reads the Bond'
	},
	{
		part: 'drawer/drawer-description.svelte',
		preset: 'drawer.description',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.description) — layer reads the Bond'
	},
	{
		part: 'drawer/drawer-footer.svelte',
		preset: 'drawer.footer',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.footer) — layer reads the Bond'
	},
	{
		part: 'drawer/drawer-header.svelte',
		preset: 'drawer.header',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.header) — layer reads the Bond'
	},
	{
		part: 'drawer/drawer-title.svelte',
		preset: 'drawer.title',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.title) — layer reads the Bond'
	},
	{
		part: 'dropdown-menu/dropdown-menu-trigger.svelte',
		preset: '<name>.trigger',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.trigger); bond.name chooses the module'
	},
	{
		part: 'dropdown-menu/item/dropdown-menu-item.svelte',
		preset: '<name>.item',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.item); bond.name chooses the module'
	},
	{
		part: 'popover/popover-content.svelte',
		preset: '<name>.content',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presetLayer ?? presets?.content); animate driver is deliberate'
	},
	{
		part: 'popover/popover-indicator.svelte',
		preset: '<name>.indicator',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.indicator); bond.name chooses the module'
	},
	{
		part: 'popover/popover-tail.svelte',
		preset: '<name>.tail',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.tail); bond.name chooses the module'
	},
	{
		part: 'popover/popover-trigger.svelte',
		preset: '<name>.trigger',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.trigger); bond.name chooses the module'
	},
	{
		part: 'select/item/select-item.svelte',
		preset: 'select.item',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.item) — layer reads the Bond'
	},
	{
		part: 'select/select-placeholder.svelte',
		preset: '<name>.placeholder',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.placeholder); bond.name chooses the module'
	},
	{
		part: 'select/select-selection.svelte',
		preset: '<name>.value',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.value); bond.name chooses the module'
	},
	{
		part: 'slider/slider.svelte',
		preset: 'slider.track',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.track) — layer reads root props'
	},
	{
		part: 'slider/slider.svelte',
		preset: 'slider.fill',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.fill) — layer reads root props'
	},
	{
		part: 'slider/slider.svelte',
		preset: 'slider.thumb',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.thumb) — layer reads root props'
	},
	{
		part: 'stack/stack-item.svelte',
		preset: 'stack.item',
		verdict: 'justified',
		ref: CASCADE,
		note: 'consumer presetLayer prop — layer is the composition-root slot'
	},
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
		part: 'tabs/tab/tab-description.svelte',
		preset: 'tab.description',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.description) — layer reads the Bond'
	},
	{
		part: 'tabs/tab/tab-header.svelte',
		preset: 'tab.header',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.header) — layer reads the Bond'
	},
	{
		part: 'tabs/tabs-content.svelte',
		preset: 'tabs.content',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.content) — layer reads the Bond'
	},
	{
		part: 'tabs/tabs-header.svelte',
		preset: 'tabs.header',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.header) — layer reads the Bond'
	},
	{
		part: 'tree/tree-body.svelte',
		preset: 'tree.body',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.body) — layer reads the Bond'
	},
	{
		part: 'tree/tree-header.svelte',
		preset: 'tree.header',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.header) — layer reads the Bond'
	},
	{
		part: 'tree/tree-indicator.svelte',
		preset: 'tree.indicator',
		verdict: 'justified',
		ref: CASCADE,
		note: 'family preset-layer slot (presets?.indicator) — layer reads the Bond'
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
		note: 'variantProps (disabled/readonly/required) drive effective variants from the Bond'
	},
	{
		part: 'input/input-root.svelte',
		preset: 'input',
		verdict: 'justified',
		ref: VARIANTS,
		note: 'variantProps (value/checked/files) drive effective variants from the Bond'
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
		note: 'variantProps (bondProps) drive effective variants from the Bond'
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
		part: 'portal/instance/portal-host.svelte',
		preset: '<none>',
		verdict: 'justified',
		ref: PORTAL_HOST_JUSTIFICATION,
		note: 'infra surface with no preset slot; layer arrives with the outer part props packet'
	},
	{
		part: 'portal/surface/portal-surface.svelte',
		preset: '<none>',
		verdict: 'justified',
		ref: PORTAL_SURFACE_JUSTIFICATION,
		note: 'infra surface with no preset slot; layer arrives with the outer part props packet'
	},
	{
		part: 'input/shared.ts',
		preset: '<none>',
		verdict: 'justified',
		ref: SHARED_CONTROL_JUSTIFICATION,
		note: 'per-control hub: each control decides its lane via variantProps/instance options'
	}
];
