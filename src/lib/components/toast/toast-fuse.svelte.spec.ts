import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from '@vitest/browser/context';
import Fixture from '$ixirjs/ui/test/vite-plugin/fuse-toast.test.svelte';

// Static call sites: under `IXIR_FUSE=1` each `<Toast.Root>` but the bound one is one fused
// component, whose unbound `open` the recipe overrides itself. Both builds must behave the same.
describe('Toast at a static call site', () => {
	it('closes an unbound literal-open item from its close control and reports it', async () => {
		const onopenchange = vi.fn();
		const { container } = render(Fixture, { onopenchange });
		const item = container.querySelector('[data-testid="item-a"]')!;
		expect(item.getAttribute('data-state')).toBe('open');
		expect(item.getAttribute('role')).toBeNull();
		expect(item.querySelector('h4')?.textContent).toBe('Item a');
		await userEvent.click(container.querySelector('[data-testid="close-a"]')!);
		expect(item.getAttribute('data-state')).toBe('closed');
		expect(onopenchange).toHaveBeenCalledOnce();
		expect(onopenchange.mock.calls[0]![0]).toBe(false);
		expect(container.querySelector('[data-testid="item-b"]')!.getAttribute('data-state')).toBe(
			'open'
		);
	});

	it("lets a consumer's click prevent the close", async () => {
		const onopenchange = vi.fn();
		const onclick = vi.fn((event: MouseEvent) => event.preventDefault());
		const { container } = render(Fixture, { onopenchange, onclick });
		await userEvent.click(container.querySelector('[data-testid="close-b"]')!);
		expect(onclick).toHaveBeenCalledOnce();
		expect(onopenchange).not.toHaveBeenCalled();
		expect(container.querySelector('[data-testid="item-b"]')!.getAttribute('data-state')).toBe(
			'open'
		);
	});

	it('labels the region, names the default close and closes the full toast', async () => {
		const { container } = render(Fixture);
		const full = container.querySelector('[data-testid="full"]')!;
		const close = container.querySelector('[data-testid="full-close"]')!;
		expect(full.getAttribute('role')).toBe('status');
		expect(full.getAttribute('aria-labelledby')).toBe(full.querySelector('p')!.id);
		expect(close.getAttribute('aria-label')).toBe('Dismiss notification');
		expect(close.querySelector('svg')).not.toBeNull();
		await userEvent.click(close);
		expect(full.getAttribute('data-state')).toBe('closed');
	});
});
