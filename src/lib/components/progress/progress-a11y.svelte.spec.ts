import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ProgressLinear from './progress-linear.svelte';
import ProgressCircular from './progress-circular.svelte';

describe.each([
	['linear', ProgressLinear],
	['circular', ProgressCircular]
] as const)('Progress %s ARIA', (_, Progress) => {
	it('clamps aria-valuenow into [0, max]', () => {
		const over = render(Progress, { value: 150, max: 100 });
		expect(over.container.querySelector('[role="progressbar"]')).toHaveAttribute(
			'aria-valuenow',
			'100'
		);
		const under = render(Progress, { value: -5 });
		expect(under.container.querySelector('[role="progressbar"]')).toHaveAttribute(
			'aria-valuenow',
			'0'
		);
	});

	it('omits aria-valuenow while indeterminate', () => {
		const { container } = render(Progress, { value: null });
		const bar = container.querySelector('[role="progressbar"]');
		expect(bar).not.toHaveAttribute('aria-valuenow');
		expect(bar).toHaveAttribute('data-indeterminate', 'true');
	});
});
