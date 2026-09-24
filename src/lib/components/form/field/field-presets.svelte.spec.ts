import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import Probe from '$ixirjs/ui/test/components/form/field/field-presets.test.svelte';

describe('Form and Field — per-instance presets', () => {
	it('layers each slot on its own part only', async () => {
		render(Probe);
		await tick();

		const cls = (selector: string) => document.querySelector(selector)!.className;
		expect(cls('form')).toContain('layer-form');
		expect(cls('[id^="field-root-"]')).toContain('layer-root');
		expect(cls('[id^="field-label-"]')).toContain('layer-label');
		expect(cls('[data-testid="control"]')).toContain('layer-control');
		expect(cls('[id^="field-description-"]')).toContain('layer-helper');
		expect(cls('[id^="field-label-"]')).not.toContain('layer-root');
	});
});
