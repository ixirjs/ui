import type { Component } from 'svelte';

export type ExampleLoader = () => Promise<{ default: Component }>;

/** What `createExampleLoader` returns — spread into `<DocExample>`. */
export type ExampleFn = (src: string) => { component: ExampleLoader; code: string };

// Creates an `ex(src)` helper bound to glob-registered example files.
// Pass two import.meta.glob calls (loaders + raw sources); spread result into DocExample.
// The source is shown verbatim: examples import the published `@ixirjs/ui` specifiers, so the code a
// reader copies is the code that compiled (`examples.spec.ts` keeps internal aliases out).
export function createExampleLoader(
	loaders: Record<string, () => Promise<unknown>>,
	sources: Record<string, string>
) {
	return function ex(src: string): { component: ExampleLoader; code: string } {
		return {
			component: loaders[src] as ExampleLoader,
			code: sources[src] ?? ''
		};
	};
}
