import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import TabsAtomProbe from '$ixirjs/ui/test/components/tabs/tabs-atom-probe.test.svelte';
import TabsCallbackFixture from '$ixirjs/ui/test/components/tabs/tabs-callback.test.svelte';
import TabStopProbe from '$ixirjs/ui/test/components/tabs/tabs-tab-stop.test.svelte';

// `Tab.Body` registers its content with the parent `Tabs` bond so `Tabs.Content` can render it.
// That registration used to live only inside `$effect.pre`, which never runs during SSR — every
// panel rendered empty until hydration. See tab-body.svelte.
describe('Tabs — SSR content coverage', () => {
	it('renders the active panel body during SSR, not only after hydration', () => {
		const { body } = render(TabsAtomProbe);
		expect(body).toContain('Panel one');
	});
});

describe('Tabs — SSR tab stop', () => {
	it('renders exactly one tab stop when the selected tab is not the first', () => {
		const { body } = render(TabStopProbe, { props: { value: 'two' } });
		expect(body.match(/tabindex="0"/g)).toHaveLength(1);
		expect(body).toMatch(/<[^>]*tabindex="0"[^>]*>\s*(<!---->)?two/);
	});

	it('selects the first enabled tab when no value is given', () => {
		const { body } = render(TabsCallbackFixture);
		expect(body.match(/aria-selected="true"/g)).toHaveLength(1);
		expect(body).toMatch(/aria-selected="true"[^>]*>\s*(<!---->)?One/);
	});
});
