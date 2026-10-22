import { flushSync } from 'svelte';
import { render } from 'vitest-browser-svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Fixture from '$ixirjs/ui/test/perf/popup-updates.test.svelte';

type FixtureExports = { highlight(value: string): void; choose(value: string): void };

const counts = vi.hoisted(() => ({ attrs: 0 }));
// Count the actual parts' attribute construction, not a synthetic gated stand-in.
vi.mock('$ixirjs/ui/kernel/kernel.svelte', async (original) => {
	const actual = await original<typeof import('$ixirjs/ui/kernel/kernel.svelte')>();
	return {
		...actual,
		Kernel: {
			...actual.Kernel,
			element(...[props, spec]: Parameters<typeof actual.Kernel.element>) {
				const attrs = spec.attrs;
				return actual.Kernel.element(props, {
					...spec,
					...(typeof attrs === 'function'
						? {
								attrs: () => {
									counts.attrs++;
									return attrs();
								}
							}
						: {})
				});
			}
		}
	};
});

beforeEach(() => {
	counts.attrs = 0;
});

describe('popup item update work', () => {
	for (const family of ['select', 'combobox', 'dropdown-menu'] as const) {
		it.each([100, 400])(`${family}: only changed predicates rebuild attributes (n=%i)`, (n) => {
			const { component: instance, container } = render(Fixture, { family, n });
			const component = instance as unknown as FixtureExports;
			flushSync();
			flushSync(() => component.highlight('0'));
			counts.attrs = 0;
			flushSync(() => component.highlight('1'));
			expect(counts.attrs).toBe(2);
			expect(container.querySelectorAll('[data-highlighted="true"]')).toHaveLength(1);
			expect(container.querySelector('[data-highlighted="true"]')?.textContent).toBe('1');
			if (family !== 'dropdown-menu') {
				flushSync(() => component.choose('0'));
				counts.attrs = 0;
				flushSync(() => component.choose('1'));
				expect(counts.attrs).toBe(2);
				expect(container.querySelectorAll('[aria-selected="true"]')).toHaveLength(1);
				expect(container.querySelector('[aria-selected="true"]')?.textContent).toBe('1');
			}
		});

		it(`${family}: a theme may deliberately depend on shared state`, () => {
			const { component: instance, container } = render(Fixture, {
				family,
				n: 10,
				reactiveTheme: true
			});
			const component = instance as unknown as FixtureExports;
			flushSync();
			flushSync(() => component.highlight('1'));
			expect(container.querySelectorAll('.theme-after')).toHaveLength(10);
		});
	}
});
