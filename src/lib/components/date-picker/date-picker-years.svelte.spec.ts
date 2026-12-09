import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import DatePickerOpen from '$ixirjs/ui/test/components/date-picker/date-picker-open.test.svelte';

// The last match: the years grid renders after the months view's own year button.
const button = (text: string) =>
	[...document.querySelectorAll<HTMLButtonElement>('button')]
		.filter((b) => b.textContent?.trim() === text)
		.at(-1)!;

// Header → months view → its year button → the years grid, as a user gets there.
async function openYears(pivote: Date) {
	render(DatePickerOpen, { pivote });
	await tick();
	document.querySelector<HTMLButtonElement>('nav button:not([aria-label])')!.click();
	await tick();
	button(String(pivote.getFullYear())).click();
	await tick();
}

describe('DatePicker.Years', () => {
	it("rings today's year, apart from the selected one", async () => {
		const today = new Date().getFullYear();
		await openYears(new Date(today - 3, 0, 1));
		expect(button(String(today)).className).toContain('ring-1');
		expect(button(String(today)).getAttribute('aria-current')).toBeNull();
		expect(button(String(today - 3)).getAttribute('aria-current')).toBe('date');
		expect(button(String(today - 3)).className).not.toContain('ring-1');
	});

	it('does not ring the selected year when it is also today', async () => {
		const today = new Date().getFullYear();
		await openYears(new Date(today, 0, 1));
		expect(button(String(today)).getAttribute('aria-current')).toBe('date');
		expect(button(String(today)).className).not.toContain('ring-1');
	});
});
