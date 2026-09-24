import { describe, expect, it } from 'vitest';
import { PortalBond } from '$ixirjs/ui/components/portal/instance/bond.svelte';
import { PortalsBond } from '$ixirjs/ui/components/portal/registry';
import { LAYER_BASE, resolveZIndexOffset } from './elevation';

describe('portal elevation', () => {
	it('normalizes offsets and final-value functions', () => {
		expect(resolveZIndexOffset(3, LAYER_BASE.modal)).toBe(3);
		expect(resolveZIndexOffset((natural) => natural + 7, LAYER_BASE.modal)).toBe(7);
		expect(resolveZIndexOffset(undefined, 20)).toBe(0);
		expect(resolveZIndexOffset(Number.NaN, 20)).toBe(0);
	});
	it('scopes custom bands and built-in overrides to the registry', () => {
		const left = PortalsBond.create({ id: 'left' });
		const right = PortalsBond.create({ id: 'right' });
		left.registerBand('custom', 600);
		right.registerBand('custom', 700);
		left.registerBand('ambient', 999);
		expect(left.band('custom')).toBe(600);
		expect(right.band('custom')).toBe(700);
		expect(left.band('ambient')).toBe(999);
		expect(right.band('ambient')).toBe(30);
		expect(() => right.band('missing')).toThrow(/Unknown layer band/);
	});
	it('keeps anchors local, live, and removable', () => {
		const left = PortalBond.create({ id: 'left' });
		const right = PortalBond.create({ id: 'right' });
		let value = 100;
		const off = left.anchor('header', () => value);
		right.anchor('header', () => 200);
		expect(left.elevation({ band: 'positioned', relation: { below: 'header' } })).toBe(99);
		expect(right.elevation({ band: 'positioned', relation: { above: 'header' } })).toBe(201);
		value = 50;
		expect(left.readAnchor('header')).toBe(50);
		expect(
			left.elevation({ band: 'positioned', relation: { below: 'header' }, 'z-index': 5 })
		).toBe(54);
		off();
		expect(left.readAnchor('header')).toBeUndefined();
		expect(left.elevation({ band: 'positioned', relation: { below: 'header' } })).toBe(10);
	});
	it('allows offsets to reorder bands within a portal', () => {
		const portal = PortalBond.create({ id: 'local' });
		expect(portal.elevation({ band: 'positioned', 'z-index': 100 })).toBe(110);
		expect(portal.elevation({ band: 'modal' })).toBe(20);
	});
});
