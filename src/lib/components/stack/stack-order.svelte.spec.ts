import { render } from 'vitest-browser-svelte';
import { flushSync, tick } from 'svelte';
import { describe, expect, it } from 'vitest';
import type { StackBond } from './bond.svelte';
import StackItems from '$ixirjs/ui/test/components/stack/stack-items.test.svelte';

describe('Stack order', () => {
	it('drops every item that unmounts in one flush, keeping the survivors', async () => {
		let bond: StackBond | undefined;
		const { rerender } = render(StackItems, {
			values: ['a', 'b', 'c', 'd'],
			onbond: (b: StackBond) => (bond = b)
		});
		flushSync();
		expect(bond!.items.map((i) => i.id)).toEqual(['a', 'b', 'c', 'd']);

		// Three unmounts in the same flush: each used to write back a stale snapshot that still
		// held the other two, so all but one were resurrected.
		await rerender({ values: ['a'] });
		await tick();
		await tick();
		expect(bond!.items.map((i) => i.id)).toEqual(['a']);
		expect(bond!.getZIndex('b')).toBe(0);
		expect(bond!.getZIndex('a')).toBe(1);
	});

	it('gives each item its own z-index and keeps it current through reorders', async () => {
		let bond: StackBond | undefined;
		const screen = render(StackItems, {
			values: ['a', 'b', 'c'],
			onbond: (b: StackBond) => (bond = b)
		});
		flushSync();
		const z = (v: string) =>
			(screen.container.querySelector(`[data-stack-item="${v}"]`) as HTMLElement).style.zIndex;
		expect([z('a'), z('b'), z('c')]).toEqual(['1', '2', '3']);

		bond!.sendToBack('c');
		flushSync();
		expect([z('a'), z('b'), z('c')]).toEqual(['2', '3', '1']);
		bond!.bringForward('c');
		flushSync();
		expect([z('a'), z('b'), z('c')]).toEqual(['1', '3', '2']);
		bond!.bringToFront('a');
		flushSync();
		expect([z('a'), z('b'), z('c')]).toEqual(['3', '2', '1']);
		bond!.sendBackward('a');
		flushSync();
		expect([z('a'), z('b'), z('c')]).toEqual(['2', '3', '1']);
	});
});
