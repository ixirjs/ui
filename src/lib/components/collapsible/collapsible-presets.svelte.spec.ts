import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Fixture from '$ixirjs/ui/test/components/collapsible/collapsible-presets.test.svelte';

it('applies one presets layer per Collapsible part', () => {
	const slots = ['root', 'header', 'body', 'indicator'] as const;
	const presets = Object.fromEntries(slots.map((slot) => [slot, { class: `p-${slot}` }]));
	const { container, unmount } = render(Fixture, { presets });
	for (const slot of slots) expect(container.querySelector(`.p-${slot}`), slot).not.toBeNull();
	expect(container.querySelector('[presets]')).toBeNull();
	unmount();
});
