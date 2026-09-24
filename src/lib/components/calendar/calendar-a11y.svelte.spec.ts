import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from '@vitest/browser/context';
import { tick } from 'svelte';
import CalendarGrid from '$ixirjs/ui/test/components/calendar/calendar-grid.test.svelte';

// March 2026 starts on a Sunday, so the grid's first cell is March 1.
const MARCH = new Date(2026, 2, 1);
const dayOf = (container: HTMLElement, date: Date) =>
	container.querySelector<HTMLElement>(`[id^="calendar-day-${date.getTime()}-"]`)!;
const tabStops = (container: HTMLElement) =>
	[...container.querySelectorAll<HTMLElement>('[role="gridcell"][tabindex="0"]')].map((cell) =>
		cell.textContent?.trim()
	);
const gridLabel = (container: HTMLElement) =>
	container.querySelector('[role="grid"]')!.getAttribute('aria-label');

async function settle() {
	await tick();
	await tick();
}

describe('Calendar accessibility', () => {
	it('is a labelled group holding a grid of week rows under column headers', () => {
		const { container } = render(CalendarGrid, { pivote: MARCH });
		const root = container.querySelector('[data-atom="calendar-root"]')!;
		expect(root.getAttribute('role')).toBe('group');
		expect(root.getAttribute('aria-label')).toBe('Calendar');

		const grid = root.querySelector('[role="grid"]')!;
		const rows = [...grid.querySelectorAll(':scope > [role="row"]')];
		expect(rows).toHaveLength(7);
		const headers = [...rows[0]!.querySelectorAll('[role="columnheader"]')].map(
			(cell) => cell.textContent
		);
		expect(headers).toEqual([
			'Sunday',
			'Monday',
			'Tuesday',
			'Wednesday',
			'Thursday',
			'Friday',
			'Saturday'
		]);
		for (const week of rows.slice(1)) {
			expect(week.querySelectorAll(':scope > [role="gridcell"]')).toHaveLength(7);
		}
		// The visible weekday row is a sibling of the grid, so it is hidden from assistive tech.
		expect(root.querySelector('[role="row"][aria-hidden="true"]')).not.toBeNull();
	});

	it('takes its accessible name from labels, and a consumer role/name over its own', () => {
		const { container } = render(CalendarGrid, {
			pivote: MARCH,
			labels: { calendar: 'Calendrier' }
		});
		const root = container.querySelector('[data-atom="calendar-root"]')!;
		expect(root.getAttribute('aria-label')).toBe('Calendrier');
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const second = render(CalendarGrid, {
			pivote: MARCH,
			...({ role: 'dialog', 'aria-label': 'Choose date' } as object)
		});
		const other = second.container.querySelector('[data-atom="calendar-root"]')!;
		expect(other.getAttribute('role')).toBe('dialog');
		expect(other.getAttribute('aria-label')).toBe('Choose date');
		expect(warn.mock.calls.flat().join(' ')).not.toMatch(/role attribute|aria-label/);
		warn.mockRestore();
	});

	it('keeps one tab stop: the selected day, else the first enabled day', () => {
		const selected = render(CalendarGrid, { pivote: MARCH, value: new Date(2026, 2, 14) });
		expect(tabStops(selected.container)).toEqual(['14']);

		const plain = render(CalendarGrid, { pivote: MARCH });
		expect(tabStops(plain.container)).toEqual(['1']);

		const bounded = render(CalendarGrid, { pivote: MARCH, min: new Date(2026, 2, 5) });
		expect(tabStops(bounded.container)).toEqual(['5']);
	});

	it('moves focus by day, week, week edge, month and year, following into other months', async () => {
		const { container } = render(CalendarGrid, { pivote: MARCH, value: new Date(2026, 2, 14) });
		dayOf(container, new Date(2026, 2, 14)).focus();

		const expectFocus = async (date: Date) => {
			await settle();
			expect(document.activeElement).toBe(dayOf(container, date));
			expect(document.activeElement!.getAttribute('tabindex')).toBe('0');
			expect(tabStops(container)).toHaveLength(1);
		};

		await userEvent.keyboard('{ArrowRight}');
		await expectFocus(new Date(2026, 2, 15));
		await userEvent.keyboard('{ArrowDown}');
		await expectFocus(new Date(2026, 2, 22));
		await userEvent.keyboard('{ArrowLeft}');
		await expectFocus(new Date(2026, 2, 21));
		await userEvent.keyboard('{ArrowUp}');
		await expectFocus(new Date(2026, 2, 14));
		await userEvent.keyboard('{Home}');
		await expectFocus(new Date(2026, 2, 8));
		await userEvent.keyboard('{End}');
		await expectFocus(new Date(2026, 2, 14));
		await userEvent.keyboard('{PageDown}');
		await expectFocus(new Date(2026, 3, 14));
		expect(gridLabel(container)).toBe('April 2026');
		await userEvent.keyboard('{Shift>}{PageUp}{/Shift}');
		await expectFocus(new Date(2025, 3, 14));
		await userEvent.keyboard('{PageUp}');
		await expectFocus(new Date(2025, 2, 14));
		expect(gridLabel(container)).toBe('March 2025');
	});

	it('crosses a month boundary with the arrows and swaps left/right in RTL', async () => {
		const { container } = render(CalendarGrid, { pivote: MARCH, dir: 'rtl' });
		dayOf(container, new Date(2026, 2, 1)).focus();
		await userEvent.keyboard('{ArrowRight}');
		await settle();
		expect(document.activeElement).toBe(dayOf(container, new Date(2026, 1, 28)));
		expect(gridLabel(container)).toBe('February 2026');
		await userEvent.keyboard('{ArrowLeft}');
		await settle();
		expect(document.activeElement).toBe(dayOf(container, new Date(2026, 2, 1)));
		expect(gridLabel(container)).toBe('March 2026');
	});

	it('selects with Enter and Space, but never a disabled day', async () => {
		const onvaluechange = vi.fn();
		const { container } = render(CalendarGrid, {
			pivote: MARCH,
			value: new Date(2026, 2, 14),
			max: new Date(2026, 2, 16),
			onvaluechange
		});
		dayOf(container, new Date(2026, 2, 14)).focus();
		await userEvent.keyboard('{ArrowRight}{Enter}');
		expect(onvaluechange).toHaveBeenLastCalledWith(new Date(2026, 2, 15), expect.anything());
		await userEvent.keyboard('{ArrowRight}[Space]');
		expect(onvaluechange).toHaveBeenLastCalledWith(new Date(2026, 2, 16), expect.anything());

		onvaluechange.mockClear();
		await userEvent.keyboard('{ArrowRight}');
		await settle();
		// Disabled (past max) yet focusable, per the APG.
		expect(document.activeElement).toBe(dayOf(container, new Date(2026, 2, 17)));
		await userEvent.keyboard('{Enter}[Space]');
		expect(onvaluechange).not.toHaveBeenCalled();
	});

	it('names months and weekdays in the given locale', () => {
		const { container } = render(CalendarGrid, { pivote: MARCH, locale: 'fr-FR' });
		expect(gridLabel(container)).toBe('mars 2026');
		const headers = [...container.querySelectorAll('[role="grid"] [role="columnheader"]')].map(
			(cell) => cell.textContent
		);
		expect(headers).toEqual([
			'dimanche',
			'lundi',
			'mardi',
			'mercredi',
			'jeudi',
			'vendredi',
			'samedi'
		]);
	});
});
