import { describe, expect, it } from 'vitest';
import { createGeometry, createPagination, type GeometryRect } from '$ixirjs/ui/capability';

class TestState {
	page = $state(1);
	pageSize = $state(10);
	total = $state(25);
}

describe('remaining Layer 1 state/model primitives', () => {
	it('createPagination derives boundaries and moves between pages', () => {
		const state = new TestState();
		const pagination = createPagination({
			page: () => state.page,
			pageSize: () => state.pageSize,
			total: () => state.total,
			setPage: (page) => {
				state.page = page;
			}
		});

		expect(pagination.pageCount).toBe(3);
		expect(pagination.page).toBe(1);
		expect(pagination.startIndex).toBe(0);
		expect(pagination.endIndex).toBe(10); // exclusive end
		expect(pagination.hasPrevious).toBe(false);
		expect(pagination.hasNext).toBe(true);

		pagination.nextPage();
		expect(state.page).toBe(2);
		expect(pagination.hasPrevious).toBe(true);

		pagination.previousPage();
		expect(state.page).toBe(1);
	});

	it('clamps exposed pages as totals and page sizes change without writing the backing', () => {
		const state = new TestState();
		state.page = 3;
		const pagination = createPagination({
			page: () => state.page,
			pageSize: () => state.pageSize,
			total: () => state.total,
			setPage: () => {
				throw new Error('Reads must not write');
			}
		});

		expect(pagination.page).toBe(3);
		state.total = 5;
		expect(pagination.page).toBe(1);
		expect(pagination.startIndex).toBe(0);
		expect(pagination.endIndex).toBe(5);
		expect(pagination.hasPrevious).toBe(false);
		expect(pagination.hasNext).toBe(false);
		expect(state.page).toBe(3);

		state.total = 25;
		expect(pagination.page).toBe(3);
		state.pageSize = 20;
		expect(pagination.page).toBe(2);
		expect(pagination.startIndex).toBe(20);
		expect(pagination.endIndex).toBe(25);
		state.total = 0;
		expect(pagination.page).toBe(1);
		expect(pagination.startIndex).toBe(0);
		expect(pagination.endIndex).toBe(0);
		expect(state.page).toBe(3);

		const unknownTotal = createPagination({ page: () => 3, pageSize: () => 10 });
		expect(unknownTotal.page).toBe(3);
		expect(unknownTotal.startIndex).toBe(20);
		expect(unknownTotal.endIndex).toBe(30);
		expect(unknownTotal.hasNext).toBe(true);
	});

	it('createPagination coerces a nonsensical backing into a usable range', () => {
		const state = new TestState();
		const pagination = createPagination({
			page: () => state.page,
			pageSize: () => state.pageSize,
			total: () => state.total
		});

		state.total = -1;
		state.page = Number.NaN;
		state.pageSize = Number.POSITIVE_INFINITY;
		expect(pagination.total).toBe(0);
		expect(pagination.page).toBe(1);
		expect(pagination.pageSize).toBe(1);
		expect(pagination.startIndex).toBe(0);
		expect(pagination.endIndex).toBe(0);
	});

	// The geometry model is a named-rect store a family writes measurements into. It has no
	// ARIA/data projection of its own — that was removed as unused.
	it('createGeometry stores, reads back, and clears named rects', () => {
		const rect: GeometryRect = {
			x: 1,
			y: 2,
			width: 30,
			height: 40,
			top: 2,
			right: 31,
			bottom: 42,
			left: 1
		};
		const geometry = createGeometry();

		expect(geometry.rect('thumb')).toBeUndefined();
		expect(geometry.keys()).toEqual([]);

		geometry.setRect('thumb', rect);
		expect(geometry.keys()).toEqual(['thumb']);
		expect(geometry.rect('thumb')).toEqual(rect);

		geometry.clear('thumb');
		expect(geometry.rect('thumb')).toBeUndefined();
		expect(geometry.keys()).toEqual([]);
	});
});
