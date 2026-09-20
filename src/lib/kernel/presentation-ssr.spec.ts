import { describe, expect, it } from 'vitest';
import { installPreset } from '$ixirjs/ui/preset';
import { createPresentation } from '$ixirjs/ui/kernel/presentation.svelte';

/**
 * The server half of the presentation dual shape (`presentation.svelte.ts`).
 *
 * On the server there is no tracking: `createPresentation` must evaluate every axis ONCE at call
 * time and hand back a plain data object. The browser's six-accessor view and the `$derived.by`
 * signal around the same fold are pure overhead there — the module comment calls the accessor
 * object "the single largest per-part cost in SSR profiles". This spec pins the shape the SSR
 * build actually takes.
 *
 * Runs under the node environment (`esm-env` BROWSER=false), so `createPresentation` takes its
 * eager branch. The module-level registry is installed at module scope because that is exactly
 * what `installPreset` is for ("call once at module scope ... never inside a component").
 */
installPreset({
	button: () => ({
		class: 'theme-class',
		attrs: { 'data-key': 'preset' },
		render: { as: 'section' }
	})
});

describe('createPresentation — server', () => {
	it('evaluates every axis once, at call time, and never on read', () => {
		let classCalls = 0;
		let restCalls = 0;
		const snapshot = createPresentation({
			preset: () => 'button',
			class: () => {
				classCalls += 1;
				return 'consumer-class';
			},
			restProps: () => {
				restCalls += 1;
				return { 'data-consumer': 'consumer' };
			}
		});

		// Eager: the fold already ran inside the call, before any property is read.
		expect(classCalls).toBe(1);
		expect(restCalls).toBe(1);

		// Reads are property access on a data object — they do not re-run the axes.
		expect(snapshot.class).toContain('theme-class');
		expect(snapshot.class).toContain('consumer-class');
		expect(classCalls).toBe(1);
		expect(restCalls).toBe(1);
	});

	it('merges preset attrs below consumer attrs, consumer wins on a shared key', () => {
		const snapshot = createPresentation({
			preset: () => 'button',
			restProps: () => ({ 'data-key': 'consumer', 'data-only-consumer': 'y' })
		});
		expect(snapshot.attrs).toEqual({
			'data-key': 'consumer',
			'data-only-consumer': 'y'
		});
	});

	it('returns a plain data object — no per-axis accessors', () => {
		const snapshot = createPresentation({ restProps: () => ({}) });
		for (const key of ['preset', 'class', 'attrs', 'motion', 'as', 'base'] as const) {
			const descriptor = Object.getOwnPropertyDescriptor(snapshot, key);
			expect(descriptor?.get, `${key} must be a plain data property`).toBeUndefined();
			expect(
				Object.prototype.hasOwnProperty.call(descriptor, 'value'),
				`${key} carries its value directly`
			).toBe(true);
		}
	});

	it('falls back to preset render.as/base when the consumer passes none', () => {
		const fromPreset = createPresentation({
			preset: () => 'button',
			restProps: () => ({})
		});
		expect(fromPreset.as).toBe('section');
		expect(fromPreset.base).toBeUndefined();

		const consumerWins = createPresentation({
			preset: () => 'button',
			as: () => 'article',
			restProps: () => ({})
		});
		expect(consumerWins.as).toBe('article');
	});

	it('yields an empty motion when nothing declares one', () => {
		const snapshot = createPresentation({ restProps: () => ({}) });
		expect(Object.keys(snapshot.motion)).toEqual([]);
	});
});
