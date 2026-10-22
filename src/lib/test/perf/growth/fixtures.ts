/**
 * The growth-shape registry: one entry per family that owns a child `Collection`.
 *
 * Membership is not a judgement call — `grep -rn "this.collection<" src/lib/components` is the list.
 * A family that registers n children with one parent Bond can develop the O(n²) described in
 * `docs/research/perf-vs-shadcn-2026-08.md` §7; one that cannot, cannot.
 */
import Accordion from './accordion.test.svelte';
import DataGrid from './datagrid.test.svelte';
import DataGridColumns from './datagrid-columns.test.svelte';
import DataGridSelect from './datagrid-select.test.svelte';
import DropdownMenu from './dropdown-menu.test.svelte';
import Radio from './radio.test.svelte';
import Select from './select.test.svelte';
import Stepper from './stepper.test.svelte';
import Tabs from './tabs.test.svelte';
import Tree from './tree.test.svelte';
import TreeDepth from './tree-depth.test.svelte';
import Stack from './stack.test.svelte';

export type GrowthFixture = {
	name: string;
	/** What one child IS — printed, never assumed. */
	unit: string;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	component: any;
	/**
	 * Mount sizes. Lower them only for a family too slow to run the default — and if you have to,
	 * that is itself the finding, so say why here.
	 */
	counts?: [number, number, number, number];
	/**
	 * An UPDATE fixture: mounted untimed, then this runs (and flushes) 20× per sample and only that is
	 * timed. Leave unset for a mount fixture. Each call must change something — alternate targets.
	 */
	act?: (root: HTMLElement) => void;
	/**
	 * Per-fixture exponent ceiling, and then the ONLY exponent gate (no baseline tolerance): an update
	 * fixture's k reads ~1 fixed or not, so it guards against a quadratic, not against drift.
	 */
	ceiling?: number;
};

/** The i-th match, alternating between the first two, so every `act` call is a real change. */
function alternate(selector: string, fire: (el: HTMLElement) => void) {
	let i = 0;
	return (root: HTMLElement) => {
		const all = root.ownerDocument.querySelectorAll<HTMLElement>(selector);
		fire(all[i++ % 2]!);
	};
}

const click = (el: HTMLElement) => el.click();
const key = (name: string) => (el: HTMLElement) => {
	el.focus();
	el.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
};

// The update axis: time per interaction at four sizes. A per-child read of owner state makes one
// interaction re-RESOLVE every sibling; the per-part `$derived` gates (calendar-day's pattern) cut
// that to two parts. k still reads ~1 afterwards — each sibling still re-checks its own cheap boolean
// — so k cannot tell fixed from unfixed here. The gate is the 1.5 ceiling (a quadratic); the
// absolute times below are the evidence, and are machine-specific.
// 2026-10-05 at n=400: accordion 3.6 → 1.0 ms, tree 3.3 → 1.3, tabs 18.7 → 12.0, datagrid 3.3 → 2.3.
const UPDATE_CEILING = 1.5;

export const FIXTURES: GrowthFixture[] = [
	{ name: 'accordion', unit: 'item', component: Accordion },
	{ name: 'tabs', unit: 'tab', component: Tabs },
	// A first-class Stack axis; Tabs only exercises it indirectly and never times teardown.
	{ name: 'stack', unit: 'item', component: Stack, ceiling: 1.5 },
	{ name: 'tree', unit: 'node', component: Tree },
	// The other axis of the same family. The node fixture renders n siblings at depth 2, so every
	// read that walks the ancestor chain -- `keyboardOwner`, which every header's `attrs` goes
	// through -- costs O(1) there and is unmeasured. One node per level makes n the depth.
	{ name: 'tree-depth', unit: 'level', component: TreeDepth, counts: [25, 50, 100, 200] },
	{ name: 'datagrid', unit: 'row', component: DataGrid },
	// The other axis of the same family. The row fixture renders no columns at all, so the only
	// owner-wide per-child read the grid has — every cell resolving its column through
	// `columns.values` — is unreachable from it. Counts are halved because one unit here is a
	// column across four rows, i.e. five rendered parts rather than one.
	{
		name: 'datagrid-columns',
		unit: 'column',
		component: DataGridColumns,
		counts: [25, 50, 100, 200]
	},
	// Named for the component DIRECTORY, not for convenience: `growth-coverage.spec.ts` compares
	// this list against `src/lib/components/*`, so a nickname reads as an uncovered family.
	{ name: 'dropdown-menu', unit: 'item', component: DropdownMenu },
	{ name: 'select', unit: 'option', component: Select },
	{ name: 'stepper', unit: 'step', component: Stepper },
	{ name: 'radio', unit: 'radio', component: Radio },
	{
		name: 'accordion-toggle',
		unit: 'item',
		component: Accordion,
		act: alternate('button[aria-expanded]', click),
		ceiling: UPDATE_CEILING
	},
	{
		name: 'tabs-switch',
		unit: 'tab',
		component: Tabs,
		act: alternate('[role="tab"]', click),
		ceiling: UPDATE_CEILING
	},
	{
		// Focus alternates between the first two visible treeitems; ArrowDown/Up would walk off.
		name: 'tree-arrow',
		unit: 'node',
		component: Tree,
		act: (() => {
			let i = 0;
			return (root: HTMLElement) => {
				const items = root.ownerDocument.querySelectorAll<HTMLElement>('[role="treeitem"]');
				const from = items[i % 2]!;
				key(i++ % 2 ? 'ArrowUp' : 'ArrowDown')(from);
			};
		})(),
		ceiling: UPDATE_CEILING
	},
	{
		name: 'datagrid-select',
		unit: 'row',
		component: DataGridSelect,
		// Row 0 on, row 1 on, … — one row flips per action; n − 1 must not re-resolve.
		act: alternate('input[type="checkbox"]', click),
		ceiling: UPDATE_CEILING
	},
	{
		name: 'radio-select',
		unit: 'radio',
		component: Radio,
		act: alternate('input[type="radio"]', click),
		ceiling: UPDATE_CEILING
	}
];

export const DEFAULT_COUNTS: [number, number, number, number] = [50, 100, 200, 400];
