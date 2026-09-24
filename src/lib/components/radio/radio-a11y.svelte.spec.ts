import { render } from 'vitest-browser-svelte';
import { page, userEvent } from '@vitest/browser/context';
import { describe, expect, it, vi } from 'vitest';
import RadioCallbackTest from '$ixirjs/ui/test/components/radio/radio-callback.test.svelte';
import RadioRovingTest from '$ixirjs/ui/test/components/radio/radio-roving.test.svelte';
import Radio from './radio.svelte';

describe('Radio accessibility', () => {
	it('exposes the group as a radiogroup and emits no name unless one is given', () => {
		render(RadioCallbackTest);
		const group = document.querySelector('[role="radiogroup"]')!;
		expect(group).not.toBeNull();

		const radios = group.querySelectorAll<HTMLInputElement>('input[type="radio"]');
		expect(radios).toHaveLength(2);
		expect(radios[0]!.hasAttribute('name')).toBe(false);
		expect(radios[1]!.hasAttribute('name')).toBe(false);
	});

	it('submits no stray field without a name, and the given name with one', () => {
		const unnamed = render(RadioRovingTest, { value: 'a' });
		const form = () => document.querySelector<HTMLFormElement>('[data-testid="form"]')!;
		expect([...new FormData(form()).keys()]).toEqual([]);
		unnamed.unmount();

		render(RadioRovingTest, { value: 'c', name: 'letter' });
		expect(new FormData(form()).get('letter')).toBe('c');
	});

	it('keeps one tab stop: the checked radio, else the first enabled one', async () => {
		const tabbable = () =>
			[...document.querySelectorAll<HTMLInputElement>('input[type="radio"]')]
				.filter((radio) => radio.tabIndex === 0)
				.map((radio) => radio.value);

		const checked = render(RadioRovingTest, { value: 'c' });
		expect(tabbable()).toEqual(['c']);
		checked.unmount();

		render(RadioRovingTest);
		expect(tabbable()).toEqual(['a']);
	});

	it('keeps the stop on the first enabled radio when the value matches no enabled radio', async () => {
		const tabbable = () =>
			[...document.querySelectorAll<HTMLInputElement>('input[type="radio"]')]
				.filter((radio) => radio.tabIndex === 0)
				.map((radio) => radio.value);
		for (const value of ['', 'zzz', 'b']) {
			const view = render(RadioRovingTest, { value });
			await expect.poll(tabbable).toEqual(['a']);
			view.unmount();
		}
	});

	it('validates a required group without a name as one group', async () => {
		const form = () => document.querySelector<HTMLFormElement>('[data-testid="form"]')!;
		const unchecked = render(RadioRovingTest, { required: true });
		expect(form().checkValidity()).toBe(false);
		unchecked.unmount();

		render(RadioRovingTest, { required: true, value: 'c' });
		await expect.poll(() => form().checkValidity()).toBe(true);
		expect([...new FormData(form()).keys()]).toEqual([]);
		(page.getByRole('radio', { name: 'D' }).element() as HTMLInputElement).click();
		await expect.poll(() => form().checkValidity()).toBe(true);
	});

	it('keeps native required on every radio of a named group', () => {
		render(RadioRovingTest, { required: true, name: 'letter' });
		const radios = [...document.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
		expect(radios.every((radio) => radio.required)).toBe(true);
		expect(document.querySelector<HTMLFormElement>('form')!.checkValidity()).toBe(false);
	});

	it('moves focus and selection with arrow keys, wrapping and skipping disabled radios', async () => {
		render(RadioRovingTest, { value: 'a' });
		const radio = (label: string) => page.getByRole('radio', { name: label });

		(radio('A').element() as HTMLInputElement).focus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(radio('C')).toBeChecked();
		await expect.element(radio('C')).toHaveFocus();
		await expect.element(page.getByTestId('value')).toHaveTextContent('c');

		await userEvent.keyboard('{ArrowRight}');
		await expect.element(radio('D')).toBeChecked();

		await userEvent.keyboard('{ArrowDown}');
		await expect.element(radio('A')).toBeChecked();

		await userEvent.keyboard('{ArrowUp}');
		await expect.element(radio('D')).toBeChecked();

		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(radio('C')).toBeChecked();
		await expect.element(radio('C')).toHaveAttribute('tabindex', '0');
		await expect.element(radio('A')).toHaveAttribute('tabindex', '-1');
	});

	it('swaps Left and Right under RTL', async () => {
		render(RadioRovingTest, { value: 'a', dir: 'rtl' });
		const radio = (label: string) => page.getByRole('radio', { name: label });

		(radio('A').element() as HTMLInputElement).focus();
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(radio('C')).toBeChecked();
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(radio('A')).toBeChecked();
	});

	it('blocks a readonly radio from being checked by click or arrow key', async () => {
		const oncheckedchange = vi.fn();
		const oninput = vi.fn();
		render(Radio, { value: 'beta', group: 'alpha', readonly: true, oncheckedchange, oninput });
		const input = document.querySelector<HTMLInputElement>('input[type="radio"]')!;

		input.click();
		expect(input.checked).toBe(false);

		input.focus();
		await userEvent.keyboard('{ArrowDown}');
		expect(input.checked).toBe(false);

		expect(oninput).not.toHaveBeenCalled();
		expect(oncheckedchange).not.toHaveBeenCalled();
	});

	it('routes aria naming to the input and renders children in the label', () => {
		render(Radio, { value: 'a', 'aria-label': 'Option A' });
		const input = document.querySelector<HTMLInputElement>('input[type="radio"]')!;
		expect(input.getAttribute('aria-label')).toBe('Option A');
		expect(input.closest('label')!.hasAttribute('aria-label')).toBe(false);
	});
});
