import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from '@vitest/browser/context';
import { tick } from 'svelte';
import Fixture from '$ixirjs/ui/test/components/datagrid/datagrid-aria.test.svelte';

type FixtureProps = Parameters<typeof render<typeof Fixture>>[1];

// An APG `grid`: one tab stop that roves between cells and column headers, moved by the arrow keys.
describe('DataGrid grid semantics', () => {
	const setup = async (props: FixtureProps) => {
		const view = render(Fixture, props);
		await tick();
		const grid = view.container.querySelector<HTMLElement>('[role="grid"]')!;
		const headers = [...grid.querySelectorAll<HTMLElement>('[role="columnheader"]')];
		const cells = [...grid.querySelectorAll<HTMLElement>('[role="gridcell"]')];
		const key = async (key: string, init: KeyboardEventInit = {}) => {
			document.activeElement!.dispatchEvent(
				new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
			);
			await tick();
		};
		const stops = () => grid.querySelectorAll('[role="gridcell"],[role="columnheader"]');
		const tabStops = () => [...stops()].filter((el) => el.getAttribute('tabindex') === '0');
		return { ...view, grid, headers, cells, key, tabStops };
	};

	it('renders grid, columnheader, row and gridcell roles', async () => {
		const { container, unmount } = await setup({ rows: ['a'] });
		expect(container.querySelector('[role="table"]')).toBeNull();
		expect(container.querySelectorAll('[role="grid"]')).toHaveLength(1);
		expect(container.querySelectorAll('[role="columnheader"]')).toHaveLength(2);
		expect(container.querySelectorAll('[role="gridcell"]')).toHaveLength(2);
		unmount();
	});

	it('has exactly one tab stop, the first column header, until focus moves', async () => {
		const { headers, cells, tabStops, key, unmount } = await setup({ rows: ['a', 'b'] });
		expect(tabStops()).toEqual([headers[0]]);
		// Only the stop carries a tabindex; a cell gets one just in time.
		for (const el of [headers[1]!, ...cells]) expect(el.hasAttribute('tabindex')).toBe(false);

		headers[0]!.focus();
		await key('ArrowDown');
		expect(document.activeElement).toBe(cells[0]);
		expect(tabStops()).toEqual([cells[0]]);
		unmount();
	});

	it('makes a clicked cell the tab stop and focuses it', async () => {
		const { cells, tabStops, unmount } = await setup({ rows: ['a', 'b'] });
		cells[3]!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
		expect(tabStops()).toEqual([cells[3]]);
		cells[3]!.focus();
		expect(document.activeElement).toBe(cells[3]);
		unmount();
	});

	it('keeps a moved stop through a column re-render', async () => {
		const { headers, tabStops, key, unmount } = await setup({ rows: ['a'] });
		headers[0]!.focus();
		await key('Enter'); // sorts: every column header re-renders
		await key('ArrowRight');
		await tick();
		expect(tabStops()).toEqual([headers[1]]);
		headers[0]!.click(); // sorts again, with the stop elsewhere
		await tick();
		expect(tabStops()).toEqual([headers[1]]);
		unmount();
	});

	it('makes the first cell the tab stop when there is no header', async () => {
		const { cells, tabStops, key, unmount } = await setup({ rows: ['a', 'b'], header: false });
		expect(tabStops()).toEqual([cells[0]]);
		cells[0]!.focus();
		await key('ArrowDown');
		expect(document.activeElement).toBe(cells[2]);
		expect(tabStops()).toEqual([cells[2]]);
		unmount();
	});

	it('moves the tab stop back to the first header when its row unmounts', async () => {
		const { headers, cells, tabStops, key, rerender, unmount } = await setup({ rows: ['a', 'b'] });
		headers[0]!.focus();
		await key('ArrowDown');
		expect(tabStops()).toEqual([cells[0]]);
		await rerender({ rows: ['b'] });
		await new Promise((resolve) => setTimeout(resolve));
		await tick();
		expect(tabStops()).toEqual([headers[0]]);
		unmount();
	});

	it('moves with the arrows, Home/End and Ctrl+Home/End', async () => {
		const { headers, cells, key, unmount } = await setup({ rows: ['a', 'b'] });
		const [a0, a1, , b1] = cells;
		headers[0]!.focus();

		await key('ArrowRight');
		expect(document.activeElement).toBe(headers[1]);
		await key('ArrowRight'); // the row's end: stays
		expect(document.activeElement).toBe(headers[1]);
		await key('ArrowDown');
		expect(document.activeElement).toBe(a1);
		await key('Home');
		expect(document.activeElement).toBe(a0);
		await key('End');
		expect(document.activeElement).toBe(a1);
		await key('End', { ctrlKey: true });
		expect(document.activeElement).toBe(b1);
		await key('ArrowLeft');
		await key('ArrowUp');
		expect(document.activeElement).toBe(a0);
		await key('Home', { ctrlKey: true });
		expect(document.activeElement).toBe(headers[0]);
		await key('ArrowUp'); // the grid's top: stays
		expect(document.activeElement).toBe(headers[0]);
		unmount();
	});

	it('swaps ArrowLeft and ArrowRight in RTL', async () => {
		const { headers, key, unmount } = await setup({ rows: ['a'], dir: 'rtl' });
		headers[0]!.focus();
		await key('ArrowLeft');
		expect(document.activeElement).toBe(headers[1]);
		await key('ArrowRight');
		expect(document.activeElement).toBe(headers[0]);
		unmount();
	});

	it('moves ten rows with PageDown/PageUp, clamped to the grid', async () => {
		const rows = 'abcdefghijkl'.split('');
		const { headers, key, unmount } = await setup({ rows });
		headers[0]!.focus();
		await key('PageDown');
		expect(document.activeElement?.textContent?.trim()).toBe('j');
		await key('PageDown');
		expect(document.activeElement?.textContent?.trim()).toBe('l');
		await key('PageUp');
		expect(document.activeElement?.textContent?.trim()).toBe('b');
		await key('PageUp');
		expect(document.activeElement).toBe(headers[0]);
		unmount();
	});

	it('hands focus to a lone control in the cell and keeps its keys', async () => {
		const { grid, headers, cells, tabStops, key, unmount } = await setup({
			rows: ['a', 'b'],
			checkbox: true,
			selectable: true
		});
		headers[0]!.focus();
		await key('ArrowDown');
		const box = cells[0]!.querySelector('input[type="checkbox"]');
		expect(document.activeElement).toBe(box);
		expect(tabStops()).toEqual([cells[0]]);

		// Arrows still navigate from the control.
		await key('ArrowDown');
		expect(document.activeElement).toBe(cells[2]!.querySelector('input[type="checkbox"]'));

		// Tab takes every in-cell control out of the tab sequence, so it leaves the grid.
		await key('Tab');
		for (const input of grid.querySelectorAll<HTMLInputElement>('input'))
			expect(input.tabIndex).toBe(-1);
		unmount();
	});

	it('moves the stop off a column that is hidden while holding it', async () => {
		const { headers, cells, tabStops, key, rerender, unmount } = await setup({ rows: ['a'] });
		headers[0]!.focus();
		await key('ArrowDown');
		await key('ArrowRight');
		expect(tabStops()).toEqual([cells[1]]);
		await rerender({ hideStatus: true });
		await new Promise((resolve) => setTimeout(resolve));
		await tick();
		expect(cells[1]!.hidden).toBe(true);
		expect(cells[1]!.hasAttribute('tabindex')).toBe(false);
		expect(tabStops()).toEqual([headers[0]]);
		unmount();
	});

	it('keeps in-cell controls out of the tab order from mount: Shift+Tab lands on the stop', async () => {
		const { grid, headers, unmount } = await setup({
			rows: ['a', 'b'],
			checkbox: true,
			selectable: true,
			trailing: true
		});
		for (const input of grid.querySelectorAll<HTMLInputElement>('input'))
			expect(input.tabIndex).toBe(-1);
		document.querySelector<HTMLElement>('[data-testid="after"]')!.focus();
		await userEvent.tab({ shift: true });
		expect(document.activeElement).toBe(headers[0]);
		unmount();
	});

	it('tames the controls of rows mounted later', async () => {
		const { grid, rerender, unmount } = await setup({ rows: ['a'], checkbox: true });
		await rerender({ rows: ['a', 'b'] });
		await new Promise((resolve) => setTimeout(resolve));
		const inputs = [...grid.querySelectorAll<HTMLInputElement>('input')];
		expect(inputs).toHaveLength(2);
		for (const input of inputs) expect(input.tabIndex).toBe(-1);
		unmount();
	});

	it('keeps focus on a cell with a lone text input: Enter/F2 edit, Escape returns', async () => {
		const { headers, cells, key, unmount } = await setup({ rows: ['a', 'b'], input: true });
		const field = cells[1]!.querySelector('input')!;
		headers[0]!.focus();
		await key('ArrowRight');
		await key('ArrowDown');
		expect(document.activeElement).toBe(cells[1]);
		await key('ArrowDown'); // arrows still navigate from the cell
		expect(document.activeElement).toBe(cells[3]);
		await key('ArrowUp');
		await key('Enter');
		expect(document.activeElement).toBe(field);
		await key('ArrowLeft'); // the input's key, not the grid's
		expect(document.activeElement).toBe(field);
		await key('Escape');
		expect(document.activeElement).toBe(cells[1]);
		await key('F2');
		expect(document.activeElement).toBe(field);
		unmount();
	});

	it('makes bind:values alone selectable, and warns about a checkbox in a grid that is not', async () => {
		const bound = await setup({ rows: ['a', 'b'], bindValues: true });
		const rowsOf = (root: ParentNode) => root.querySelectorAll('[role="row"]:not([data-header])');
		expect([...rowsOf(bound.container)].map((row) => row.getAttribute('aria-selected'))).toEqual([
			'false',
			'false'
		]);
		expect(bound.grid.getAttribute('aria-multiselectable')).toBe('true');
		bound.unmount();

		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const plain = await setup({ rows: ['a', 'b'], checkbox: true });
		expect(
			warn.mock.calls.filter(([message]) => String(message).includes('DataGrid.Checkbox'))
		).toHaveLength(1);
		warn.mockRestore();
		plain.unmount();
	});

	it('still sorts from a focused sortable header with Enter and Space', async () => {
		const { headers, key, unmount } = await setup({ rows: ['a'] });
		const [name, status] = headers as [HTMLElement, HTMLElement];
		name.focus();
		await key('Enter');
		expect(name.getAttribute('aria-sort')).toMatch(/^(ascending|descending)$/);
		const first = name.getAttribute('aria-sort');
		await key(' ');
		expect(name.getAttribute('aria-sort')).not.toBe(first);
		expect(status.hasAttribute('aria-sort')).toBe(false);
		unmount();
	});

	it('writes aria-selected on every row or on none, from the root', async () => {
		const plain = await setup({ rows: ['a', 'b'], checkbox: true });
		expect(plain.container.querySelector('[aria-selected]')).toBeNull();
		expect(plain.grid.hasAttribute('aria-multiselectable')).toBe(false);
		plain.unmount();

		const selectable = await setup({ rows: ['a', 'b'], selectable: true });
		const bodyRows = selectable.container.querySelectorAll('[role="row"]:not([data-header])');
		expect([...bodyRows].map((row) => row.getAttribute('aria-selected'))).toEqual([
			'false',
			'false'
		]);
		expect(selectable.grid.getAttribute('aria-multiselectable')).toBe('true');
		selectable.unmount();
	});

	it('marks a loading grid busy', async () => {
		const { grid, rerender, unmount } = await setup({ rows: ['a'], loading: true });
		expect(grid.getAttribute('aria-busy')).toBe('true');
		await rerender({ loading: false });
		expect(grid.hasAttribute('aria-busy')).toBe(false);
		unmount();
	});

	it('renders the empty snippet as one full-width row while there are no rows', async () => {
		const { container, rerender, unmount } = await setup({ rows: [] });
		const cell = [...container.querySelectorAll<HTMLElement>('[role="gridcell"]')].find(
			(el) => el.textContent?.trim() === 'Nothing here'
		);
		expect(cell?.parentElement?.getAttribute('role')).toBe('row');
		expect(cell?.style.gridColumn).toBe('1 / -1');

		await rerender({ rows: ['a'] });
		expect(container.textContent).not.toContain('Nothing here');
		unmount();
	});

	it('applies each part preset layer', async () => {
		const { container, grid, unmount } = await setup({
			rows: ['a'],
			presets: {
				root: { class: 'p-root' },
				header: { class: 'p-header' },
				body: { class: 'p-body' },
				footer: { class: 'p-footer' },
				row: { class: 'p-row' },
				column: { class: 'p-column' },
				cell: { class: 'p-cell' }
			}
		});
		expect(grid.classList).toContain('p-root');
		for (const name of ['p-header', 'p-body', 'p-footer', 'p-row', 'p-column', 'p-cell']) {
			expect(container.querySelector(`.${name}`), name).not.toBeNull();
		}
		expect(container.querySelector('[role="gridcell"].p-cell')).not.toBeNull();
		expect(container.querySelector('[role="columnheader"].p-column')).not.toBeNull();
		unmount();
	});
});
