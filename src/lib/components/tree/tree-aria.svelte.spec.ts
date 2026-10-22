import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from '@vitest/browser/context';
import { tick } from 'svelte';
import Probe from '$ixirjs/ui/test/components/tree/tree-keyboard.test.svelte';
import LeafProbe from '$ixirjs/ui/test/components/tree/tree-leaf.test.svelte';

// root(open) ─┬─ a(closed, has a1)
//             └─ b(open, has b1)
describe('Tree ARIA structure', () => {
	const setup = () => {
		const { container, unmount } = render(Probe);
		const item = (label: string) =>
			[...container.querySelectorAll<HTMLElement>('[role="treeitem"]')].find(
				(el) => el.textContent?.trim() === label
			)!;
		return { container, item, unmount };
	};

	it('makes only the outermost node the tree; nested wrappers are presentational', () => {
		const { container, item, unmount } = setup();
		const trees = container.querySelectorAll('[role="tree"]');
		expect(trees).toHaveLength(1);
		expect(trees[0]!.getAttribute('aria-labelledby')).toBe(item('root').id);
		// a, b, b1 — every node but the outermost; `a1` waits for `a`'s first open.
		expect(container.querySelectorAll('[role="none"]')).toHaveLength(3);
		unmount();
	});

	it('gives each treeitem its nesting level and owns its group', async () => {
		const { item, unmount } = setup();
		// `a` is closed, so its subtree is not built yet: open it once.
		item('a').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
		await tick();
		expect(item('root').getAttribute('aria-level')).toBe('1');
		expect(item('a').getAttribute('aria-level')).toBe('2');
		expect(item('b').getAttribute('aria-level')).toBe('2');
		expect(item('a1').getAttribute('aria-level')).toBe('3');
		expect(item('b1').getAttribute('aria-level')).toBe('3');

		const group = document.getElementById(item('a').getAttribute('aria-owns')!);
		expect(group?.getAttribute('role')).toBe('group');
		expect(group?.contains(item('a1'))).toBe(true);
		unmount();
	});

	it('keeps each treeitem named by its own label, not its owned subtree', async () => {
		const { unmount } = setup();
		await expect.element(page.getByRole('treeitem', { name: 'b', exact: true })).toBeVisible();
		await expect.element(page.getByRole('treeitem', { name: 'b1', exact: true })).toBeVisible();
		unmount();
	});

	it('swaps Right and Left in a right-to-left context', async () => {
		const { container, item, unmount } = setup();
		container.dir = 'rtl';
		const key = async (key: string) => {
			document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
			await tick();
		};

		item('a').focus();
		await key('ArrowLeft');
		expect(item('a').getAttribute('aria-expanded')).toBe('true');
		await key('ArrowLeft');
		expect(document.activeElement).toBe(item('a1'));
		await key('ArrowRight');
		expect(document.activeElement).toBe(item('a'));
		await key('ArrowRight');
		expect(item('a').getAttribute('aria-expanded')).toBe('false');
		unmount();
	});

	it("builds a closed node's subtree on its first open, then keeps it", async () => {
		const { item, unmount } = setup();
		const toggle = async () => {
			item('a').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
			await tick();
		};
		expect(item('a1')).toBeUndefined();
		// Expandable though its subtree is deferred: ArrowRight still opens it.
		item('a').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
		await tick();
		expect(item('a1')).toBeDefined();
		await toggle();
		expect(item('a').getAttribute('aria-expanded')).toBe('false');
		expect(item('a1')).toBeDefined();
		unmount();
	});

	it('gives aria-expanded only to a node with a body', async () => {
		render(LeafProbe);
		await expect
			.element(page.getByRole('treeitem', { name: 'branch', exact: true }))
			.toHaveAttribute('aria-expanded', 'true');
		await expect
			.element(page.getByRole('treeitem', { name: 'leaf', exact: true }))
			.not.toHaveAttribute('aria-expanded');
	});
});
