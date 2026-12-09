/**
 * Swatch as a plain function — the one definition of its `Kernel.element` config. `swatch.svelte`
 * calls it; the `ixir()` Vite plugin's fusion calls the same recipe from a generated component
 * (`fuse.json`), which renders the same exported `swatchBody` snippet as the shipped part.
 */
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import { label } from './labels';
import type { SwatchProps } from './types';

type Props = () => Record<string, unknown>;

/** The swatch's own props, each read live through a thunk. */
export type SwatchRootInput = {
	readonly color: () => SwatchProps['color'];
	readonly labels: () => SwatchProps['labels'];
};

/** What `swatchBody` reads, live: the leaf hands it to the body as its argument. */
export type SwatchView = { readonly color: () => string; readonly isEmpty: () => boolean };

/** `id` is unused: a swatch derives no part ids. Returns the shape fusion expects of a dispatching root. */
export function swatchRoot(_id: string, input: SwatchRootInput, rest: Props) {
	const color = () => input.color() ?? '';
	const isEmpty = $derived(!color().trim());

	const el = Kernel.element(rest, {
		preset: 'swatch',
		class: 'swatch',
		as: 'span',
		attrs: () => ({
			role: 'img',
			'aria-label': isEmpty
				? label(input.labels(), 'empty')
				: label(input.labels(), 'color')(color()),
			title: color() || undefined
		})
	});
	// Plain closures, not getters: an accessor literal costs measurably more to build per swatch.
	const view: SwatchView = { color, isEmpty: () => isEmpty };
	// Dispatches rather than writing a literal `<span>`: `swatch.svelte` owns a scoped style block
	// (`.checkerboard`), and Svelte stamps its scope hash onto any spread-bearing element in the
	// template. The leaf renders the element from Kernel's module, so the hash stays off it.
	return { bond: undefined, el, leaf: Kernel.render(el), args: view };
}
