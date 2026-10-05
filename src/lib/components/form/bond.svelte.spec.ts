import { describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { formatPath } from '$ixirjs/ui/validation/path';
import { FormBond } from './bond.svelte';
import { FieldBond } from './field/bond.svelte';

vi.mock('$ixirjs/ui/validation/path', { spy: true });

const field = (form: FormBond, name: string) =>
	new FieldBond({ name, disabled: false, readonly: false, extend: {} }, form);

describe('FormBond', () => {
	it('indexes errors once: 50 fields asking errorsFor do not format every path per field', () => {
		const errors = Object.fromEntries(
			Array.from({ length: 50 }, (_, i) => [`f${i}`, [`bad ${i}`]])
		);
		const form = FormBond.create({ errors });
		const cleanup = $effect.root(() => {
			vi.mocked(formatPath).mockClear();
			for (let i = 0; i < 50; i++) expect(form.errorsFor(`f${i}`)).toHaveLength(1);
		});
		// One index build (50) plus one normalize per lookup (50) — not 50 × 50.
		const calls = vi.mocked(formatPath).mock.calls.length;
		expect(calls).toBeGreaterThan(0);
		expect(calls).toBeLessThanOrEqual(100);
		cleanup();
	});

	it('a mounted field appears in `fields` reactively', () => {
		const form = FormBond.create({});
		const seen: number[] = [];
		const cleanup = $effect.root(() => {
			$effect(() => {
				seen.push(form.fields.length);
			});
		});
		flushSync();
		const release = form.mountField('a', field(form, 'a'));
		flushSync();
		release();
		flushSync();
		expect(seen).toEqual([0, 1, 0]);
		cleanup();
	});
});
