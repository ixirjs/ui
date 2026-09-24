import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Swatch from './swatch.svelte';

const name = () => document.querySelector('[role="img"]')!.getAttribute('aria-label');

describe('Swatch — accessible name', () => {
	it('defaults to English', () => {
		const empty = render(Swatch, {});
		expect(name()).toBe('No color');
		empty.unmount();

		render(Swatch, { color: '#336699' });
		expect(name()).toBe('Color: #336699');
	});

	it('takes overrides from `labels`, keeping the default for missing keys', () => {
		const empty = render(Swatch, { labels: { empty: 'Aucune couleur' } });
		expect(name()).toBe('Aucune couleur');
		empty.unmount();

		const custom = render(Swatch, {
			color: 'red',
			labels: { color: (color: string) => `Couleur : ${color}` }
		});
		expect(name()).toBe('Couleur : red');
		custom.unmount();

		render(Swatch, { color: 'red', labels: { empty: 'Aucune couleur' } });
		expect(name()).toBe('Color: red');
	});
});
