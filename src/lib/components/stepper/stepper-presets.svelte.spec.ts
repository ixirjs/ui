import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Fixture from '$ixirjs/ui/test/components/stepper/stepper-presets.test.svelte';

it('applies one presets layer per Stepper part', () => {
	const slots = ['root', 'header', 'body', 'footer', 'content'] as const;
	const presets = Object.fromEntries(slots.map((slot) => [slot, { class: `p-${slot}` }]));
	const { container, unmount } = render(Fixture, { presets });
	for (const slot of slots) expect(container.querySelector(`.p-${slot}`), slot).not.toBeNull();
	expect(container.querySelector('[presets]')).toBeNull();
	unmount();
});
