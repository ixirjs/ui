import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Fixture from '$ixirjs/ui/test/components/popover-dialog/popover-dialog-title-description.test.svelte';

// Title and Description are Dialog's parts, re-exported: they key their preset and id off
// `bond.name`, so under the fused Bond they resolve `popover-dialog.*` and name the dialog.
describe('PopoverDialog title and description', () => {
	it('labels and describes the dialog through the fused Bond', async () => {
		const { unmount } = render(Fixture);

		const title = document.querySelector<HTMLElement>('[data-testid="title"]')!;
		const description = document.querySelector<HTMLElement>('[data-testid="description"]')!;
		expect(title.id).toMatch(/^popover-dialog-title-/);
		expect(description.id).toMatch(/^popover-dialog-description-/);
		expect(title).toHaveAttribute('role', 'heading');

		const dialog = document.querySelector<HTMLElement>(`[aria-labelledby="${title.id}"]`);
		expect(dialog).not.toBeNull();
		expect(dialog).toHaveAttribute('aria-describedby', description.id);
		expect(dialog!.contains(title)).toBe(true);

		unmount();
	});
});
