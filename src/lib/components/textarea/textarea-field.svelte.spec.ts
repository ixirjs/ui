import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from '@vitest/browser/context';
import { tick } from 'svelte';
import Veto from '$ixirjs/ui/test/components/textarea/textarea-veto.test.svelte';
import Probe, {
	capturedField
} from '$ixirjs/ui/test/components/textarea/textarea-field.test.svelte';

describe('Textarea.Input as Field.Control base', () => {
	it('commits typed text to the field and validates on input', async () => {
		render(Probe);
		await tick();
		const field = capturedField!;

		await page.getByTestId('textarea').fill('hello');
		expect(field.value).toBe('hello');
		expect(field.isInvalid).toBe(false);

		await page.getByTestId('textarea').fill('');
		await tick();
		expect(field.value).toBe('');
		expect(field.isInvalid).toBe(true);
		expect(document.querySelector('[id^="field-error-"]')?.textContent?.trim()).toBe(
			'Message is required'
		);
	});

	it('layers presets.root on the root and presets.input on the textarea', async () => {
		render(Probe);
		await tick();

		expect(document.querySelector('[data-testid="root"]')!.className).toContain('layer-root');
		const textarea = document.querySelector('textarea')!;
		expect(textarea.className).toContain('layer-input');
		expect(textarea.className).not.toContain('layer-root');
	});
});

describe('Textarea.Input vetoed input', () => {
	it('writes neither the bound value nor the callback when the input was prevented', async () => {
		render(Veto);
		// A typed `input` is not cancelable; a synthetic one is, which is what the gate is for.
		const textarea = document.querySelector<HTMLTextAreaElement>('[data-testid="textarea"]')!;
		textarea.value = 'typed';
		textarea.dispatchEvent(new InputEvent('input', { bubbles: true, cancelable: true }));
		await tick();
		expect(document.querySelector('[data-testid="value"]')!.textContent).toBe('start');
		expect(document.querySelector('[data-testid="calls"]')!.textContent).toBe('0');
	});
});
