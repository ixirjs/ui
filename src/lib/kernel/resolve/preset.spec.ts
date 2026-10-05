import { describe, expect, it } from 'vitest';
import { getPreset, installPreset, mergePresetLayers } from '$ixirjs/ui/preset/context.svelte';
import { defaultPreset } from '$ixirjs/ui/preset/default';
import { mergePresetRecords, preparePresetEntry, resolvePreset } from './preset';
import { simpleRecord } from './default-record';

describe('resolvePreset', () => {
	it('resolves a record without adding another factory protocol', () => {
		const value = { class: 'foo' };
		expect(resolvePreset(value)).toBe(value);
	});

	it('merges only an explicit merged-layer shape', () => {
		const result = resolvePreset(
			mergePresetLayers(
				{ class: 'a', attrs: { role: 'button' }, defaults: { variant: 'primary' } },
				{ class: 'b', attrs: { role: 'link' }, defaults: { size: 'md' } }
			)
		);
		expect(result).toEqual({
			class: ['a', 'b'],
			attrs: { role: 'link' },
			defaults: { variant: 'primary', size: 'md' }
		});
	});

	it('does not overload arrays with preset semantics', () => {
		const array = [{ class: 'a' }, { class: 'b' }];
		expect(resolvePreset(array as never)).toBe(array);
	});
});

describe('mergePresetRecords', () => {
	it('merges every closed field with deterministic ordering', () => {
		const result = mergePresetRecords([
			{
				class: 'a',
				attrs: { role: 'button', 'data-layer': 'a' },
				variants: { variant: { primary: { class: 'p1' } } },
				compounds: [{ variant: 'a' }],
				defaults: { variant: 'primary' },
				render: { as: 'div' }
			},
			{
				class: 'b',
				attrs: { role: 'link' },
				variants: { variant: { secondary: { class: 's1' } } },
				compounds: [{ variant: 'b' }],
				defaults: { size: 'md' },
				render: { as: 'span' }
			}
		]);

		expect(result).toEqual({
			class: ['a', 'b'],
			attrs: { role: 'link', 'data-layer': 'a' },
			variants: {
				variant: { primary: { class: 'p1' }, secondary: { class: 's1' } }
			},
			compounds: [{ variant: 'a' }, { variant: 'b' }],
			defaults: { variant: 'primary', size: 'md' },
			render: { as: 'span' }
		});
	});

	it('ignores unsupported fields instead of forwarding them', () => {
		const result = mergePresetRecords([
			{ class: 'safe', attachments: ['not-supported'], title: 'leak' } as never,
			{ attrs: { 'data-safe': 'yes' } }
		]);
		expect(result).toEqual({ class: 'safe', attrs: { 'data-safe': 'yes' } });
	});

	it('merges motion phases with last-writer-wins semantics', () => {
		const firstEnter = () => ({ duration: 100 });
		const secondAnimate = () => undefined;
		const result = mergePresetRecords([
			{ motion: { enter: firstEnter, exit: () => ({}) } },
			{ motion: { enter: null, animate: secondAnimate } }
		]);

		expect(result?.motion).toEqual({
			enter: null,
			exit: expect.any(Function),
			animate: secondAnimate
		});
	});

	it('preserves a global motion disable across later partial layers', () => {
		const exit = () => ({ duration: 200 });
		const result = mergePresetRecords([{ motion: null }, { motion: { exit } }]);

		expect(result?.motion).toEqual({ initial: null, enter: null, exit, animate: null });
	});

	it('merges layered variant motion with the same per-phase rules', () => {
		const exit = () => ({ duration: 200 });
		const result = mergePresetRecords([
			{ variants: { state: { open: { motion: null } } } },
			{ variants: { state: { open: { motion: { exit } } } } }
		]);

		expect(result?.variants?.state?.open).toMatchObject({
			motion: { initial: null, enter: null, exit, animate: null }
		});
	});
});

describe('simpleRecord', () => {
	it('serves a registered defaultPreset factory its frozen record, by reference', () => {
		const record = simpleRecord(defaultPreset.button);
		expect(record).toBeDefined();
		expect(Object.isFrozen(record)).toBe(true);
		expect(simpleRecord(defaultPreset.button)).toBe(record);
		expect(record).toBe(defaultPreset.button({ bond: undefined, props: {} } as never));
	});

	it('leaves an unregistered look-alike factory reactive', () => {
		expect(simpleRecord(() => ({ class: [] }))).toBeUndefined();
	});
});

describe('simpleRecord on a theme merged over a static entry', () => {
	it('merges once into a stable record equal to the per-resolve merge', () => {
		installPreset({ badge: defaultPreset.badge });
		installPreset({
			badge: { class: 'theme-badge', attrs: { 'data-theme': 'x' } } as never
		});
		const merged = getPreset('badge')!;
		expect(merged).not.toBe(defaultPreset.badge);
		const record = simpleRecord(merged);
		expect(record).toBeDefined();
		expect(simpleRecord(merged)).toBe(record);
		expect(record).toEqual(preparePresetEntry(merged)!.resolve({ bond: undefined } as never));
	});

	it('stays reactive when either side is an unregistered factory', () => {
		installPreset({ card: defaultPreset.card });
		installPreset({ card: () => ({ class: 'live' }) });
		expect(simpleRecord(getPreset('card'))).toBeUndefined();
	});
});
