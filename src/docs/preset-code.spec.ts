import { describe, expect, it } from 'vitest';
import { DEPRECATED_PRESET_KEYS, presetCodeFor, presetKeysFor } from './preset-code';

describe('presetCodeFor', () => {
	it('restates the shipped default record, not a hand-written one', () => {
		const code = presetCodeFor('card')!;
		expect(code).toContain("import { setPreset } from '@ixirjs/ui/preset';");
		expect(code).toContain("'card.content': () => ({");
		expect(code).toContain('rounded-md border border-border bg-card text-card-foreground');
		expect(code).not.toContain('card.media');
	});

	it('prints variants and defaults', () => {
		const code = presetCodeFor('button')!;
		expect(code).toMatch(/variants: \{\n\t+variant: \{\n\t+primary: \{\n\t+class: 'bg-primary/);
		expect(code).toContain("defaults: {\n\t\t\tvariant: 'primary',\n\t\t\tsize: 'md'\n\t\t}");
	});

	it('claims keys under a legacy prefix and skips deprecated ones', () => {
		expect(presetKeysFor('tabs')).toEqual(expect.arrayContaining(['tab', 'tab.header', 'tabs']));
		expect(presetKeysFor('date-picker')).toContain('datepicker.trigger');
		expect(presetKeysFor('stepper').some((key) => DEPRECATED_PRESET_KEYS.has(key))).toBe(false);
		expect(presetCodeFor('lazy')).toBeUndefined();
	});
});
