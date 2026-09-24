import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import Probe, {
	capturedField
} from '$ixirjs/ui/test/components/form/field/field-error.test.svelte';

// `Field.Error` exists so `aria-errormessage` points at the actual error text. It renders only
// while the field is invalid, which is what keeps that reference from dangling.
describe('Field.Error', () => {
	const setup = async (props: Record<string, unknown> = {}) => {
		const { unmount } = render(Probe, { value: '', ...props });
		await tick();
		return {
			unmount,
			field: capturedField!,
			control: () => document.querySelector('[data-testid="probe-control"]')!,
			error: () => document.querySelector('[id^="field-error-"]')
		};
	};

	it('renders nothing while the field is valid', async () => {
		const { error, control, unmount } = await setup();

		expect(error()).toBeNull();
		expect(control().hasAttribute('aria-errormessage')).toBe(false);

		unmount();
	});

	it('shows the first validation message and wires aria-errormessage to it', async () => {
		const { field, error, control, unmount } = await setup();

		field.validate();
		await tick();

		const node = error()!;
		expect(node).not.toBeNull();
		expect(node.textContent?.trim()).toBe('Name is required');
		expect(node.getAttribute('role')).toBe('alert');
		expect(control().getAttribute('aria-errormessage')).toBe(node.id);
		expect(control().getAttribute('aria-invalid')).toBe('true');

		unmount();
	});

	// `aria-errormessage` alone is not announced by every screen reader, so the control is also
	// described by the error — after the helper text, and only while the error is on the page.
	it('describes the control by the helper text, then the error once invalid', async () => {
		const { field, error, control, unmount } = await setup();
		const root = document.querySelector('[id^="field-root-"]')!;
		const helper = document.querySelector('[id^="field-description-"]')!;

		expect(control().getAttribute('aria-describedby')).toBe(helper.id);

		field.validate();
		await tick();
		expect(control().getAttribute('aria-describedby')).toBe(`${helper.id} ${error()!.id}`);
		// The group carries neither: the control already says it all.
		expect(root.hasAttribute('aria-describedby')).toBe(false);
		expect(root.hasAttribute('aria-invalid')).toBe(false);

		field.clear();
		await tick();
		expect(control().getAttribute('aria-describedby')).toBe(helper.id);

		unmount();
	});

	it('never names an error that is not rendered', async () => {
		const { field, control, unmount } = await setup({ renderError: false });
		const helper = document.querySelector('[id^="field-description-"]')!;

		field.validate();
		await tick();
		expect(control().getAttribute('aria-describedby')).toBe(helper.id);
		expect(control().hasAttribute('aria-errormessage')).toBe(false);

		unmount();
	});

	it('clears back to valid', async () => {
		const { field, error, control, unmount } = await setup();

		field.validate();
		await tick();
		expect(error()).not.toBeNull();

		field.clear();
		await tick();
		expect(error()).toBeNull();
		expect(control().hasAttribute('aria-errormessage')).toBe(false);

		unmount();
	});
});
