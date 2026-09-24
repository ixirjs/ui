import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import TextareaPresetProbe from '$ixirjs/ui/test/components/textarea/textarea-preset.test.svelte';

describe('textarea presentation seam', () => {
	it('applies preset classes and attrs without leaking the sentinel', () => {
		render(TextareaPresetProbe);

		const textarea = document.querySelector<HTMLTextAreaElement>('[data-testid="textarea"]');
		expect(textarea).toHaveAttribute('data-theme', 'textarea');
		expect(textarea?.className).toContain('textarea-theme');
		expect(textarea?.className).not.toContain('$preset');
		expect(textarea).not.toHaveAttribute('preset');
	});

	// `textarea` still styles the input (a theme written before `textarea.input` existed renders as
	// it did); `textarea.input` layers on the input alone.
	it('layers textarea.input over the textarea base on the input only', () => {
		render(TextareaPresetProbe);

		const root = document.querySelector('[data-testid="root"]')!;
		const textarea = document.querySelector('[data-testid="textarea"]')!;
		expect(textarea.className).toContain('textarea-theme');
		expect(textarea.className).toContain('textarea-input-theme');
		expect(root.className).toContain('textarea-theme');
		expect(root.className).not.toContain('textarea-input-theme');
	});
});
