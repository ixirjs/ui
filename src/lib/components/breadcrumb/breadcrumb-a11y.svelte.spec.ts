import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Probe from '$ixirjs/ui/test/components/breadcrumb/breadcrumb-a11y.test.svelte';

// APG breadcrumb: a labelled nav landmark around a list, the current page marked, separators hidden.
describe('Breadcrumb accessibility', () => {
	it('renders a labelled navigation landmark containing a list', () => {
		const { container } = render(Probe);
		const nav = container.querySelector('[role="navigation"]');
		expect(nav).toHaveAttribute('aria-label', 'Breadcrumb');
		expect(nav?.querySelector(':scope > ol')).not.toBeNull();
		expect(nav?.querySelectorAll('ol > li')).toHaveLength(3);
	});

	it("lets the consumer's aria-label win", () => {
		const { container } = render(Probe, { label: 'You are here' });
		expect(container.querySelector('[role="navigation"]')).toHaveAttribute(
			'aria-label',
			'You are here'
		);
	});

	it('marks the link-less item as the current page and hides separators', () => {
		const { container } = render(Probe);
		const [home, current] = container.querySelectorAll('[data-kind="breadcrumb-item"]');
		expect(home).toHaveAttribute('href', '/');
		expect(home).not.toHaveAttribute('aria-current');
		expect(current).not.toHaveAttribute('href');
		expect(current).toHaveAttribute('aria-current', 'page');
		const separator = container.querySelector('[data-kind="breadcrumb-separator"]');
		expect(separator?.closest('[aria-hidden="true"]')).not.toBeNull();
	});
});
