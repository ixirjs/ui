import { describe, expect, it } from 'vitest';
import { TabsBond } from './bond.svelte';
import type { TabBond } from './tab/bond.svelte';

const tab = (value: string, disabled = false) =>
	({ props: { value, disabled } }) as unknown as TabBond;

describe('TabsBond tab stop', () => {
	it('moves to the next enabled tab when the first enabled one unmounts', () => {
		const bond = TabsBond.create({} as never) as TabsBond;
		bond.mountItem('a', tab('a', true));
		bond.mountItem('b', tab('b'));
		bond.mountItem('c', tab('c', true));
		bond.mountItem('d', tab('d'));
		bond.props.value = undefined;
		expect(bond.tabStop).toBe('b');

		bond.unmountItem('b');
		expect(bond.tabStop).toBe('d');
		bond.unmountItem('d');
		expect(bond.tabStop).toBeUndefined();
	});
});
