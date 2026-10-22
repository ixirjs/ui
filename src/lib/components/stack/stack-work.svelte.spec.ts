import { describe, expect, it } from 'vitest';
import { StackBond } from './bond.svelte';

// Work counts include every array scan callback. Do not time GC or depend on a host CPU budget.
function countScans(run: () => void): number {
	type Callback = (item: unknown, index: number, array: unknown[]) => unknown;
	let work = 0;
	const find = Array.prototype.find;
	const some = Array.prototype.some;
	const filter = Array.prototype.filter;
	try {
		Array.prototype.find = function (fn: Callback, receiver?: unknown) {
			return find.call(this, (item, index, array) => {
				work++;
				return fn.call(receiver, item, index, array);
			});
		};
		Array.prototype.some = function (fn, receiver) {
			return some.call(this, (item, index, array) => {
				work++;
				return fn.call(receiver, item, index, array);
			});
		};
		Array.prototype.filter = function (fn: Callback, receiver?: unknown) {
			return filter.call(this, (item, index, array) => {
				work++;
				return fn.call(receiver, item, index, array);
			});
		};
		run();
	} finally {
		Array.prototype.find = find;
		Array.prototype.some = some;
		Array.prototype.filter = filter;
	}
	return work;
}

describe('Stack indexed membership and writable-view compatibility', () => {
	it.each([100, 200, 400])('avoids array scans during registration and removal (n=%i)', (n) => {
		const dispose = $effect.root(() => {
			const bond = new StackBond({});
			expect(
				countScans(() => {
					for (let i = 0; i < n; i++) bond.registerItem(String(i));
				})
			).toBe(0);
			expect(bond.getZIndex(String(n - 1))).toBe(n);
			const removed = new StackBond({});
			for (let i = 0; i < n; i++) removed.registerItem(String(i));
			expect(
				countScans(() => {
					for (let i = 0; i < n; i++) removed.unregisterItem(String(i));
				})
			).toBe(0);
			expect(removed.items).toEqual([]);
			expect(bond.items).toHaveLength(n);
		});
		dispose();
	});

	it('keeps writable snapshots, entry identity, duplicates, and legacy z-index gaps', () => {
		const dispose = $effect.root(() => {
			const bond = new StackBond({});
			bond.registerItem('a');
			bond.registerItem('b');
			bond.registerItem('c');
			bond.unregisterItem('b');
			bond.registerItem('d');
			bond.registerItem('d');
			const snapshot = bond.items;
			expect(snapshot.map((item) => item.index)).toEqual([1, 3, 3]);
			expect(bond.items).toBe(snapshot);
			snapshot.push({ id: 'external', index: 42 });
			bond.registerItem('external');
			expect(bond.items).toBe(snapshot);
			expect(bond.getZIndex('external')).toBe(0);
			bond.registerItem('next');
			expect(snapshot).toHaveLength(4);
			expect(bond.items).toHaveLength(5);
			expect(bond.items[0]).toBe(snapshot[0]);
			snapshot[0]!.id = 'renamed';
			bond.unregisterItem('renamed');
			expect(bond.items.map((item) => item.id)).toEqual(['c', 'd', 'external', 'next']);
			bond.sendToBack('next');
			expect(bond.items.map((item) => item.id)).toEqual(['next', 'c', 'd', 'external']);
		});
		dispose();
	});
});
