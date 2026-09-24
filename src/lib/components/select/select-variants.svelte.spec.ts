import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from '@vitest/browser/context';
import Variants from '$ixirjs/ui/test/components/select/select-variants.test.svelte';

const byId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
async function settle() {
	await frame();
	await frame();
}

describe('Select with a query in its content', () => {
	it('exposes one combobox: the query; the trigger is the button opening the listbox', async () => {
		const screen = render(Variants, { variant: 'content-query' });
		await settle();
		const trigger = byId('trigger');
		expect(document.querySelectorAll('[role="combobox"]')).toHaveLength(1);
		expect(byId('query')).toHaveAttribute('role', 'combobox');
		expect(trigger).not.toHaveAttribute('role', 'combobox');
		expect(trigger).not.toHaveAttribute('aria-activedescendant');
		expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
		expect(trigger.getAttribute('aria-controls')).toBe(
			document.querySelector('[role="listbox"]')!.id
		);
		screen.unmount();
	});
});

describe('Select with a query in its trigger', () => {
	it('restores focus to the query input on close, not the wrapper', async () => {
		const screen = render(Variants, { variant: 'trigger-query' });
		const query = byId('query');
		query.focus();
		await userEvent.keyboard('{ArrowDown}');
		await settle();
		expect(byId('trigger')).not.toHaveAttribute('aria-expanded');
		expect(query).toHaveAttribute('aria-expanded', 'true');
		await userEvent.keyboard('{Escape}');
		await settle();
		expect(query).toHaveAttribute('aria-expanded', 'false');
		expect(document.activeElement).toBe(query);
		screen.unmount();
	});
});

describe('Select value={null}', () => {
	it('selects an option whose value is null', async () => {
		const screen = render(Variants, { variant: 'null-value' });
		await settle();
		expect(byId('none')).toHaveAttribute('aria-selected', 'true');
		expect(byId('a')).toHaveAttribute('aria-selected', 'false');
		screen.unmount();
	});
});
