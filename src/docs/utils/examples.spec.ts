import { describe, expect, it } from 'vitest';
import pkg from '../../../package.json';

// Example sources are shown to readers verbatim, so every import must be one a consumer can write.
const sources = import.meta.glob<string>(
	['/src/lib/components/*/examples/*.svelte', '/src/lib/kernel/element/examples/*.svelte'],
	{ query: '?raw', import: 'default', eager: true }
);

const published = Object.keys(pkg.exports).map((key) => key.replace(/^\./, '@ixirjs/ui'));
const isPublished = (specifier: string) =>
	published.some((entry) =>
		entry.endsWith('/*')
			? specifier.startsWith(entry.slice(0, -1)) && !specifier.slice(entry.length - 1).includes('/')
			: specifier === entry
	);

describe('docs examples', () => {
	it('import only published @ixirjs/ui specifiers', () => {
		const wrong = Object.entries(sources).flatMap(([path, source]) =>
			[...source.matchAll(/from '([^']+)'/g)]
				.map((match) => match[1]!)
				.filter((specifier) =>
					specifier.startsWith('@ixirjs/ui') ? !isPublished(specifier) : specifier.startsWith('$')
				)
				.map((specifier) => `${path}: ${specifier}`)
		);
		expect(Object.keys(sources).length).toBeGreaterThan(100);
		expect(wrong).toEqual([]);
	});
});
