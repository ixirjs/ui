import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Label from './label.svelte';

const children = createRawSnippet(() => ({ render: () => '<i>Name</i>' }));

describe('Label', () => {
	it('is a label with its children and the preset class', () => {
		const { container } = render(Label, { children, class: 'mine' });
		const el = container.querySelector('label')!;
		expect(el.querySelector('i')?.textContent).toBe('Name');
		expect(el.classList.contains('font-medium')).toBe(true);
		expect(el.classList.contains('mine')).toBe(true);
	});

	it('maps `for` onto the label so it names the control', () => {
		const { container } = render(Label, { for: 'field' });
		expect(container.querySelector('label')!.getAttribute('for')).toBe('field');
		expect(container.querySelector('label')!.htmlFor).toBe('field');
	});

	it('omits `for` when none is given', () => {
		const { container } = render(Label, {});
		expect(container.querySelector('label')!.hasAttribute('for')).toBe(false);
	});

	it('retags through `as` and passes attributes', () => {
		const { container } = render(Label, { as: 'span', 'data-x': '1' });
		expect(container.querySelector('label')).toBeNull();
		expect(container.querySelector('span')!.getAttribute('data-x')).toBe('1');
	});
});
