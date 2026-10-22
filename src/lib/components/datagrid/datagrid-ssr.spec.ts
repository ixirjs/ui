import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import Fixture from '$ixirjs/ui/test/components/datagrid/datagrid-ssr.test.svelte';
import AriaFixture from '$ixirjs/ui/test/components/datagrid/datagrid-aria.test.svelte';

describe('DataGrid SSR', () => {
	it('renders body content without JavaScript and applies initial hidden-column projection', () => {
		const { body } = render(Fixture);

		expect(body).toContain('Alice');
		expect(body).toContain('Active');
		expect(body).toContain('Bob');
		expect(body).toContain('Pending');
		// A hidden column's cell is rendered with `hidden` rather than omitted: the cell is a literal
		// tag with no block of its own (ADR 0008, 2026-08-30), and `hidden` keeps it out of the
		// layout and the accessibility tree alike. The children anchor is optional: a cell fused by
		// the `ixir()` plugin (`bun run test:fused`) renders its text with no `<!---->` before it.
		expect(body).toMatch(/role="gridcell" hidden="">(<!---->)?classified</);
		expect(body).toMatch(/role="gridcell" hidden="">(<!---->)?private</);
	});

	it('uses the explicit fallback template during server rendering', () => {
		const { body } = render(Fixture);
		expect(body).toContain('--template-columns:repeat(3, minmax(0, 1fr))');
	});

	it('is deterministic across independent server renders', () => {
		expect(render(Fixture).body).toBe(render(Fixture).body);
	});
});

describe('DataGrid SSR grid semantics', () => {
	const count = (body: string, pattern: RegExp) => body.match(pattern)?.length ?? 0;

	it('writes aria-selected on every body row when selectable, and on none otherwise', () => {
		const selectable = render(AriaFixture, { props: { rows: ['a', 'b', 'c'], selectable: true } });
		expect(count(selectable.body, /aria-selected="false"/g)).toBe(3);
		expect(selectable.body).toContain('aria-multiselectable="true"');

		// A checkbox alone no longer marks the grid selectable mid-render (row 1 would miss it).
		const plain = render(AriaFixture, { props: { rows: ['a', 'b', 'c'], checkbox: true } });
		expect(plain.body).not.toContain('aria-selected');
		expect(plain.body).not.toContain('aria-multiselectable');
	});

	it('renders one tab stop, the first column header', () => {
		const { body } = render(AriaFixture, { props: { rows: ['a', 'b'] } });
		expect(count(body, /tabindex="0"/g)).toBe(1);
		expect(body).toMatch(/role="columnheader"[^>]*tabindex="0"/);
		// Every other cell is focusable only once the root gives it a tabindex, just in time.
		expect(count(body, /tabindex=/g)).toBe(1);
	});

	it('renders one tab stop on the first visible cell when there is no header', () => {
		const { body } = render(AriaFixture, { props: { rows: ['a', 'b'], header: false } });
		expect(count(body, /tabindex=/g)).toBe(1);
		expect(body).toMatch(/role="gridcell"[^>]*tabindex="0"[^>]*>(<!---->)*\s*a/);
	});
});
