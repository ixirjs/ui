import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Fixture from '$ixirjs/ui/test/vite-plugin/fuse-input.test.svelte';
import FactoryFixture from '$ixirjs/ui/test/components/input/input-factory.test.svelte';

type Exports = { getName(): string; setName(next: string): void; getShadow(): string };
const exports = (screen: { component: unknown }) => screen.component as unknown as Exports;
const byId = (id: string) => document.querySelector<HTMLInputElement>(`[data-testid="${id}"]`)!;
function type(input: HTMLInputElement, text: string) {
	input.value = text;
	input.dispatchEvent(new InputEvent('input', { bubbles: true }));
	flushSync();
}

// The same assertions run unfused (`test:unit`) and fused (`test:fused`, where `bind:value` reaches
// the text control's recipe as its third argument instead of a `$bindable`).
describe('Input.TextControl bindings', () => {
	it('writes a bound value both ways', () => {
		const screen = render(Fixture);
		const bound = byId('bound');
		expect(bound.value).toBe('ada');
		expect(bound.placeholder).toBe('Name 3');

		type(bound, 'grace');
		expect(exports(screen).getName()).toBe('grace');
		expect(bound.placeholder).toBe('Name 5');

		exports(screen).setName('x');
		flushSync();
		expect(bound.value).toBe('x');
		screen.unmount();
	});

	it('routes a function binding through its setter', () => {
		const screen = render(Fixture);
		type(byId('shadow'), 'abc');
		expect(exports(screen).getShadow()).toBe('ABC');
		flushSync();
		expect(byId('shadow').value).toBe('ABC');
		screen.unmount();
	});
});

describe('Input.Root factory', () => {
	it('hands the factory own, enumerable props that stay live and writable', () => {
		const screen = render(FactoryFixture);
		const props = (screen.component as unknown as { getSeen(): Record<string, unknown> }).getSeen();
		expect(Object.keys(props)).toEqual(['id', 'value', 'checked', 'files', 'presets']);
		expect({ ...props }.value).toBe('ada');

		props.value = 'grace';
		expect({ ...props }.value).toBe('grace');
		expect(() => (props.id = 'x')).toThrow(TypeError);
		screen.unmount();
	});
});
