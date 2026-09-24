import { page } from '@vitest/browser/context';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it, vi } from 'vitest';
import Switch from './switch.svelte';
// The real stylesheet: the RTL case asserts computed translation, which only Tailwind produces.
import '../../../app.css';

describe('Switch presentation', () => {
	it('applies a per-instance thumb layer without changing the root preset', () => {
		render(Switch, {
			presets: {
				thumb: { class: 'instance-thumb', attrs: { 'data-instance': 'thumb' } }
			}
		});

		const thumb = document.querySelector('.switch-thumb');
		expect(thumb).not.toBeNull();
		expect(thumb).toHaveClass('instance-thumb');
		expect(thumb).toHaveAttribute('data-instance', 'thumb');
	});

	it('mirrors the thumb travel under dir="rtl" and leaves LTR untouched', () => {
		const translate = (dir: 'ltr' | 'rtl', checked: boolean) => {
			const host = document.body.appendChild(document.createElement('div'));
			host.dir = dir;
			const { unmount } = render(Switch, { target: host, props: { checked } });
			const value = getComputedStyle(host.querySelector('.switch-thumb')!).translate;
			unmount();
			host.remove();
			return value;
		};
		// `translate-x-1` / `translate-x-6` in LTR; the same distances, negated, in RTL.
		expect(translate('ltr', false)).toBe('4px');
		expect(translate('ltr', true)).toBe('24px');
		expect(translate('rtl', false)).toBe('-4px');
		expect(translate('rtl', true)).toBe('-24px');
	});
});

describe('Switch callbacks', () => {
	it('separates native events from the committed checked-state callback', async () => {
		const onclick = vi.fn();
		const oninput = vi.fn();
		const onchange = vi.fn();
		const oncheckedchange = vi.fn();
		render(Switch, { onclick, oninput, onchange, oncheckedchange });

		expect(oncheckedchange).not.toHaveBeenCalled();

		const control = page.getByRole('switch');
		await control.click();

		const clickEvent = onclick.mock.calls[0]?.[0];
		expect(clickEvent).toBeInstanceOf(MouseEvent);
		expect(onclick.mock.calls[0]).toHaveLength(1);
		expect(oncheckedchange).toHaveBeenCalledOnce();
		expect(oncheckedchange).toHaveBeenCalledWith(true, { event: clickEvent });
		await expect.element(control).toHaveAttribute('aria-checked', 'true');

		const element = document.querySelector<HTMLButtonElement>('[role="switch"]')!;
		const inputEvent = new Event('input', { bubbles: true });
		const changeEvent = new Event('change', { bubbles: true });
		element.dispatchEvent(inputEvent);
		element.dispatchEvent(changeEvent);

		expect(oninput.mock.calls[0]).toEqual([inputEvent]);
		expect(onchange.mock.calls[0]).toEqual([changeEvent]);
		expect(oncheckedchange).toHaveBeenCalledTimes(1);
	});
});
