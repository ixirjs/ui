import { render } from 'vitest-browser-svelte';
import { expect, it, vi } from 'vitest';
import Fixture from '$ixirjs/ui/test/components/atom/snippet-dispatch.test.svelte';

it.each([false, true])(
	'keeps live props and the fixed body argument (adapter=%s)',
	async (legacy) => {
		const app = render(Fixture, { legacy });
		const first = app.container.querySelector('[data-renderer="first"]');
		expect(first?.textContent).toBe('fixed');
		await app.rerender({ title: 'after' });
		expect(app.container.querySelector('[data-renderer="first"]')).toBe(first);
		expect(first?.getAttribute('title')).toBe('after');
		await app.rerender({ kind: 'second' });
		expect(app.container.querySelector('section')?.textContent).toBe('fixed');
		await app.rerender({ kind: 'component' });
		expect(app.container.querySelector('div')?.textContent).toBe('fixed');
		await app.rerender({ kind: 'first' });
		expect(app.container.querySelector('[data-renderer="first"]')?.textContent).toBe('fixed');
	}
);

it.each([false, true])(
	'releases old snippet nodes and component replacements exactly once (adapter=%s)',
	async (legacy) => {
		const onattach = vi.fn();
		const ondetach = vi.fn();
		const app = render(Fixture, { legacy, onattach, ondetach });
		expect(onattach).toHaveBeenCalledTimes(1);
		await app.rerender({ kind: 'second' });
		expect(onattach).toHaveBeenCalledTimes(2);
		expect(ondetach).toHaveBeenCalledTimes(1);
		await app.rerender({ kind: 'component' });
		expect(onattach).toHaveBeenCalledTimes(3);
		expect(ondetach).toHaveBeenCalledTimes(2);
		app.unmount();
		expect(ondetach).toHaveBeenCalledTimes(3);
	}
);
