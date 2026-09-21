import { describe, expect, it } from 'vitest';
import { createAttachmentKey } from 'svelte/attachments';
import { createLifecycleKey, lifecycleType, getLifecycleProps } from './lifecycle.svelte';

describe('createLifecycleKey', () => {
	it('defaults to the mount phase and returns a fresh symbol each call', () => {
		const a = createLifecycleKey();
		const b = createLifecycleKey();
		expect(typeof a).toBe('symbol');
		expect(a).not.toBe(b);
		expect(lifecycleType(a)).toBe('mount');
	});

	it('encodes the requested phase', () => {
		expect(lifecycleType(createLifecycleKey('mount'))).toBe('mount');
		expect(lifecycleType(createLifecycleKey('destroy'))).toBe('destroy');
	});
});

describe('getLifecycleProps (all phases, grouped)', () => {
	it('groups every lifecycle callback by phase', () => {
		const mount = createLifecycleKey('mount');
		const mount2 = createLifecycleKey('mount');
		const destroy = createLifecycleKey('destroy');
		const mountFn = () => 'm';
		const mount2Fn = () => 'm2';
		const destroyFn = () => 'd';
		const props = {
			[mount]: mountFn,
			[mount2]: mount2Fn,
			[destroy]: destroyFn,
			class: 'ignored', // string keys ignored
			[createAttachmentKey()]: () => {} // node attachment ignored
		};

		expect(getLifecycleProps(props)).toEqual({
			mount: [mountFn, mount2Fn],
			destroy: [destroyFn]
		});
	});

	it('always returns an entry for every phase, even when empty', () => {
		expect(getLifecycleProps({})).toEqual({ mount: [], destroy: [] });
	});

	it('skips non-function values under a lifecycle key', () => {
		const key = createLifecycleKey('mount');
		expect(getLifecycleProps({ [key]: 'not-a-fn' }).mount).toEqual([]);
	});
});
