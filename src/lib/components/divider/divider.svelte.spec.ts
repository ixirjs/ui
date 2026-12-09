import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Divider from './divider.svelte';

describe('Divider', () => {
	afterEach(() => vi.restoreAllMocks());

	it('renders a void tag without the dynamic_void_element_content warning', () => {
		const warn = vi.spyOn(console, 'warn');
		const { container } = render(Divider, { as: 'hr', vertical: true });
		expect(container.querySelector('hr')).not.toBeNull();
		expect(warn.mock.calls.flat().join(' ')).not.toContain('dynamic_void_element_content');
	});

	it('still renders a non-void tag through its leaf', () => {
		const { container } = render(Divider, { as: 'span' });
		expect(container.querySelector('span.divider')).not.toBeNull();
	});
});
