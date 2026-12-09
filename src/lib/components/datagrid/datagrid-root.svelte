<script lang="ts" module>
	// APG grid navigation, resolved from the DOM at keypress: cells never register coordinates, and a
	// keypress walking one grid's rows is cheap next to the per-cell bookkeeping it replaces.
	const CELL = '[role="gridcell"],[role="columnheader"]';
	const FOCUSABLE =
		'a[href],button,input:not([type="hidden"]),select,textarea,[contenteditable]:not([contenteditable="false"]),[tabindex]';
	// Arrow keys belong to a text control, not to the grid.
	const EDITABLE =
		'textarea,select,[contenteditable]:not([contenteditable="false"]),input:not([type="checkbox"],[type="radio"],[type="button"],[type="submit"],[type="reset"])';
	/** PageUp/PageDown move this many rows (clamped): the grid does not measure its viewport. */
	const PAGE = 10;
	// The keys the grid moves on — exactly the `switch` cases in `handleKeydown`. Any other key
	// leaves before the cell matrix and the computed direction are read.
	const NAV = new Set([
		'ArrowRight',
		'ArrowLeft',
		'ArrowDown',
		'ArrowUp',
		'PageDown',
		'PageUp',
		'Home',
		'End'
	]);

	function ownCell(root: Element, node: Element): HTMLElement | null {
		const cell = node.closest<HTMLElement>(CELL);
		return cell && cell.closest('[role="grid"]') === root ? cell : null;
	}

	/**
	 * The grid's tab stops (`tabindex="0"`), normally one: the cells, not controls inside them. A
	 * hidden cell (its column hidden) is no stop even with the attribute, unless `all` — which is
	 * how `moveStop` finds a stale one to strip. A removed element is not in the query at all.
	 */
	function stopsOf(root: Element, all = false): HTMLElement[] {
		return [...root.querySelectorAll<HTMLElement>('[tabindex="0"]')].filter(
			(el) => ownCell(root, el) === el && (all || !el.hidden)
		);
	}

	/** The first visible cell or column header, in document order: where a lost stop goes. */
	function firstCell(root: Element): HTMLElement | undefined {
		for (const cell of root.querySelectorAll<HTMLElement>(CELL))
			if (!cell.hidden && ownCell(root, cell) === cell) return cell;
	}

	/** Visible cells by row, in document order — the navigation matrix. */
	function matrix(root: Element): HTMLElement[][] {
		const rows: HTMLElement[][] = [];
		for (const row of root.querySelectorAll('[role="row"]')) {
			if (row.closest('[role="grid"]') !== root) continue;
			const cells = [...row.querySelectorAll<HTMLElement>(CELL)].filter(
				(cell) => !cell.hidden && cell.closest('[role="row"]') === row
			);
			if (cells.length) rows.push(cells);
		}
		return rows;
	}

	const IN_CELL = `:is(${CELL}) :is(${FOCUSABLE})`;

	/**
	 * Take every control inside a cell under `scope` out of the tab sequence, so Tab leaves the
	 * grid from its one stop (APG: in-cell widgets are `tabindex="-1"`). The server renders them
	 * with their own tabindex; the root tames the grid at attach and each subtree mounted since.
	 */
	function tame(root: Element, scope: Element = root): void {
		const tameOne = (el: HTMLElement) => {
			if (el.tabIndex >= 0) el.tabIndex = -1;
		};
		if (scope !== root && scope.matches(IN_CELL)) tameOne(scope as HTMLElement);
		for (const el of scope.querySelectorAll<HTMLElement>(IN_CELL)) tameOne(el);
	}

	/**
	 * A cell holding exactly one control hands focus to it (APG grid, "cell contains a widget") —
	 * unless it is a text control, which would keep the arrows: that cell keeps focus, and Enter/F2
	 * enter the control (`editable`).
	 */
	function loneControl(cell: HTMLElement): HTMLElement | undefined {
		const controls = [...cell.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
			(el) => !(el as HTMLInputElement).disabled
		);
		return controls.length === 1 && !controls[0]!.matches(EDITABLE) ? controls[0] : undefined;
	}

	/** The first enabled text control in a cell: what Enter/F2 edit. */
	function editable(cell: HTMLElement): HTMLElement | undefined {
		for (const el of cell.querySelectorAll<HTMLElement>(EDITABLE))
			if (!(el as HTMLInputElement).disabled) return el;
	}
</script>

<script
	lang="ts"
	generics="T = unknown, E extends HtmlElementTagName = 'div', B extends Base = Base"
>
	import { untrack } from 'svelte';
	import { createAttachmentKey } from 'svelte/attachments';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { Base, HtmlElementTagName } from '$ixirjs/ui/authoring';
	import { DataGridBond, DataGridContext } from './bond.svelte';
	import type { DatagridRootProps } from './types';
	import './datagrid.css';

	const ID = $props.id();

	let {
		as = undefined,
		base = undefined,
		// No fallback array: `undefined` tells a grid given `values` (bound or not) from one without,
		// which is what makes `bind:values` alone selectable. `bondProps.values` still reads `[]`.
		values = $bindable(),
		template = undefined,
		fallbackTemplate = 'auto',
		loading = false,
		selectable = undefined,
		presets = undefined,
		factory = undefined,
		onvalueschange = undefined,
		children = undefined,
		...restProps
	}: DatagridRootProps<T, E, B> = $props();

	const NO_VALUES: string[] = [];
	const valuesGiven = untrack(() => values !== undefined);
	const bondProps = {
		get id() {
			return ID;
		},
		get template() {
			return template;
		},
		get values() {
			return values ?? NO_VALUES;
		},
		// A consumer binding `values` (or passing them) or listening for selection changes is
		// selecting; otherwise the Bond falls back to "while something is selected".
		get selectable() {
			return selectable ?? (valuesGiven || onvalueschange ? true : undefined);
		},
		get presets() {
			return presets;
		}
	};
	const build = untrack(() => factory);
	const bond = DataGridContext.share(
		(build ? build(bondProps) : DataGridBond.create<T>(bondProps)) as DataGridBond
	) as DataGridBond<T>;
	// Report the stored value, not `next`: a bindable's fallback is a state proxy, and a consumer
	// comparing the callback's array with `bond.props.values` must see one reference.
	bond.bindCommit((next, context) => {
		values = next;
		onvalueschange?.(values, context);
	});

	export const getBond = () => bond;

	/**
	 * Make `cell` the grid's one tab stop, in the DOM. Only the stop has a `tabindex`, so a cell is
	 * focusable once it gets one here, just in time; the render-time claimant stops rendering its own.
	 */
	function moveStop(root: HTMLElement, cell: HTMLElement) {
		if (cell.getAttribute('tabindex') === '0') return;
		for (const stop of stopsOf(root, true)) stop.removeAttribute('tabindex');
		cell.tabIndex = 0;
		bond.releaseStop();
	}

	/**
	 * After a row or column unmounted, or a column was hidden: if the stop went with it, the first
	 * visible cell takes over.
	 */
	function relocate(root: HTMLElement) {
		if (stopsOf(root).length) return;
		const first = firstCell(root);
		if (first) moveStop(root, first);
		else bond.releaseStop(true);
	}
	const rootKey = createAttachmentKey();
	// In-cell controls leave the tab sequence at attach and as rows mount: one observer per grid,
	// taming only the subtrees each batch added (a sort's re-insert re-tames just what moved).
	const attachRoot = (root: HTMLElement) => {
		tame(root);
		const observer = new MutationObserver((records) => {
			for (const record of records)
				for (const node of record.addedNodes) if (node instanceof Element) tame(root, node);
		});
		observer.observe(root, { childList: true, subtree: true });
		const unbind = bond.bindRelocate(() => relocate(root));
		return () => {
			observer.disconnect();
			unbind();
		};
	};

	function handleKeydown(event: KeyboardEvent) {
		if (event.defaultPrevented || event.altKey || event.metaKey) return;
		const root = event.currentTarget as HTMLElement;
		if (event.key === 'Tab') return tame(root);
		const target = event.target as HTMLElement;
		const cell = ownCell(root, target);
		if (!cell) return;
		// Minimal APG edit mode: a text control keeps its keys until Escape hands focus back to the
		// cell; on the cell, Enter or F2 enters it.
		if (target !== cell && target.matches(EDITABLE)) {
			if (event.key !== 'Escape') return;
			event.preventDefault();
			cell.focus();
			return;
		}
		if (target === cell && (event.key === 'Enter' || event.key === 'F2')) {
			const control = editable(cell);
			if (!control) return;
			event.preventDefault();
			control.focus();
			return;
		}
		if (!NAV.has(event.key)) return;
		const rows = matrix(root);
		const r = rows.findIndex((cells) => cells.includes(cell));
		if (r < 0) return;
		const c = rows[r]!.indexOf(cell);
		const last = rows.length - 1;
		const step = getComputedStyle(root).direction === 'rtl' ? -1 : 1;
		let next: [number, number];
		switch (event.key) {
			case 'ArrowRight':
				next = [r, c + step];
				break;
			case 'ArrowLeft':
				next = [r, c - step];
				break;
			case 'ArrowDown':
				next = [r + 1, c];
				break;
			case 'ArrowUp':
				next = [r - 1, c];
				break;
			case 'PageDown':
				next = [Math.min(r + PAGE, last), c];
				break;
			case 'PageUp':
				next = [Math.max(r - PAGE, 0), c];
				break;
			case 'Home':
				next = [event.ctrlKey ? 0 : r, 0];
				break;
			case 'End': {
				const row = event.ctrlKey ? last : r;
				next = [row, rows[row]!.length - 1];
				break;
			}
			default:
				return;
		}
		event.preventDefault();
		const cells = rows[next[0]];
		// Off either end of a row: stay. Onto a shorter row: clamp to its last cell.
		if (!cells || next[1] < 0 || (next[0] === r && next[1] >= cells.length)) return;
		const to = cells[Math.min(next[1], cells.length - 1)]!;
		// The stop first: a cell without it is not focusable. `focusin` hands off to a lone control.
		moveStop(root, to);
		to.focus();
	}

	function handleFocusin(event: FocusEvent) {
		const root = event.currentTarget as HTMLElement;
		const target = event.target as HTMLElement;
		const cell = ownCell(root, target);
		if (!cell) return;
		moveStop(root, cell);
		// Not when focus came back from inside the cell (Shift+Tab off its control), or it would loop.
		if (target === cell && !cell.contains(event.relatedTarget as Node | null))
			loneControl(cell)?.focus();
	}

	// A click on a cell makes it the stop before the browser's focus step, so the click focuses it
	// (a cell without a `tabindex` would pass focus to nothing).
	function handlePointerdown(event: PointerEvent) {
		if (event.defaultPrevented) return;
		const root = event.currentTarget as HTMLElement;
		const cell = ownCell(root, event.target as Element);
		if (cell && !cell.hidden) moveStop(root, cell);
	}

	const el = Kernel.element(() => restProps, {
		preset: 'datagrid',
		class: 'datagrid-root w-full gap-x-0 gap-y-0',
		state: bond,
		as: () => as,
		base: () => base,
		layer: () => presets?.root,
		// An APG `grid`: one tab stop (the roving cell, see `moveStop` and `DataGridBond.claimStop`) and
		// two-dimensional arrow navigation, both handled here by delegation.
		attrs: () => ({
			id: Kernel.id(ID, 'datagrid-root'),
			role: 'grid',
			'aria-multiselectable': bond.isSelectable || undefined,
			'aria-busy': loading || undefined,
			style: `--template-columns:${bond.template || fallbackTemplate}`,
			onkeydown: handleKeydown,
			onfocusin: handleFocusin,
			onpointerdown: handlePointerdown,
			[rootKey]: attachRoot
		})
	});
	const leaf = Kernel.render(el);
</script>

{@render leaf(el, children, { datagrid: bond })}
