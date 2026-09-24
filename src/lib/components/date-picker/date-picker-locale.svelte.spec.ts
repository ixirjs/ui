import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet, tick } from 'svelte';
import DatePickerOpen from '$ixirjs/ui/test/components/date-picker/date-picker-open.test.svelte';

const MARCH = new Date(2026, 2, 1);
const panel = () => document.querySelector<HTMLElement>('[data-atom="calendar-root"]')!;
const labelled = (name: string) => document.querySelector(`[aria-label="${name}"]`);

describe('DatePicker localisation', () => {
	it('keeps the English defaults and the dialog role without a role conflict', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		render(DatePickerOpen, { pivote: MARCH });
		await tick();
		expect(panel().getAttribute('role')).toBe('dialog');
		expect(panel().getAttribute('aria-label')).toBe('Choose date');
		expect(labelled('Previous month')).not.toBeNull();
		expect(labelled('Next month')).not.toBeNull();
		expect(labelled('Date picker')).not.toBeNull();
		expect(panel().querySelector('nav button:not([aria-label])')!.textContent).toMatch(
			/March\s+2026/
		);
		expect(warn.mock.calls.flat().join(' ')).not.toMatch(/role attribute|aria-label/);
		warn.mockRestore();
	});

	it('names months in the given locale, header and month picker alike', async () => {
		render(DatePickerOpen, { pivote: MARCH, locale: 'fr-FR' });
		await tick();
		expect(panel().querySelector('nav button:not([aria-label])')!.textContent).toMatch(
			/mars\s+2026/
		);
		expect(panel().querySelector('[role="grid"]')!.getAttribute('aria-label')).toBe('mars 2026');

		(panel().querySelector('nav button:not([aria-label])') as HTMLButtonElement).click();
		await tick();
		const months = [...panel().querySelectorAll('.grid-cols-3 button')].map((b) =>
			b.textContent?.trim()
		);
		expect(months.slice(0, 3)).toEqual(['janv.', 'févr.', 'mars']);
		expect(labelled('Select janv.')).not.toBeNull();
	});

	it('takes custom labels and navigation icons', async () => {
		const icon = (text: string) => createRawSnippet(() => ({ render: () => `<i>${text}</i>` }));
		render(DatePickerOpen, {
			pivote: MARCH,
			labels: {
				chooseDate: 'Choisir une date',
				previousMonth: 'Mois précédent',
				nextMonth: 'Mois suivant',
				trigger: 'Sélecteur de date',
				selectMonth: (month: string) => `Choisir ${month}`
			},
			previousIcon: icon('prev'),
			nextIcon: icon('next')
		});
		await tick();
		expect(panel().getAttribute('aria-label')).toBe('Choisir une date');
		expect(labelled('Mois précédent')!.innerHTML).toContain('<i>prev</i>');
		expect(labelled('Mois suivant')!.innerHTML).toContain('<i>next</i>');
		expect(labelled('Sélecteur de date')).not.toBeNull();

		(panel().querySelector('nav button:not([aria-label])') as HTMLButtonElement).click();
		await tick();
		expect(labelled('Choisir Mar')).not.toBeNull();
	});
});
