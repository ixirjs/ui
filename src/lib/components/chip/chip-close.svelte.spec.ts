import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ChipClose from './chip-close.svelte';

describe('Chip close button', () => {
	it('names itself and hides its decorative icon', () => {
		const { container } = render(ChipClose);
		const button = container.querySelector('button')!;
		expect(button).toHaveAttribute('aria-label', 'Remove');
		expect(button.querySelector('.ixir-icon')).toHaveAttribute('aria-hidden', 'true');
	});

	it("lets the consumer's aria-label win", () => {
		const { container } = render(ChipClose, { 'aria-label': 'Remove tag' });
		expect(container.querySelector('button')).toHaveAttribute('aria-label', 'Remove tag');
	});

	// Unit tests load no Tailwind, so this pins the classes: the 16px button plus a 4px `after:` box
	// on each side is the 24×24 hit area WCAG 2.5.8 asks for.
	it('pads its hit area through an after box', () => {
		const { container } = render(ChipClose);
		const classes = container.querySelector('button')!.classList;
		for (const name of ['relative', 'after:absolute', 'after:-inset-1'])
			expect(classes).toContain(name);
	});
});
