import { afterEach, describe, expect, it } from 'vitest';
import { focus, focusTrap } from './dom.svelte';

describe('focus utilities', () => {
	let container: HTMLElement;

	afterEach(() => container?.remove());

	function mount(html: string) {
		container = document.createElement('div');
		container.innerHTML = html;
		document.body.append(container);
		container.addEventListener('keydown', focusTrap);
		return container;
	}

	it('wraps Tab past trailing nodes that match the selectors but cannot take focus', () => {
		mount(`
			<input hidden />
			<button id="first">first</button>
			<button id="last">last</button>
			<input tabindex="-1" />
			<input hidden />
			<div hidden><button>hidden subtree</button></div>
			<div inert><button>inert</button></div>
			<button style="display: none">not rendered</button>
		`);
		container.querySelector<HTMLElement>('#last')!.focus();
		container.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
		expect(document.activeElement?.id).toBe('first');

		container.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true })
		);
		expect(document.activeElement?.id).toBe('last');
	});

	it('focuses the first tabbable node on open, skipping a hidden input', () => {
		mount(`<input hidden /><input tabindex="-1" /><button id="go">go</button>`);
		focus(container);
		expect(document.activeElement?.id).toBe('go');
	});
});
