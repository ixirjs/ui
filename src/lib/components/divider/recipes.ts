/**
 * Divider as a plain function — the one definition of its `Kernel.element` config.
 * `divider.svelte` calls it; the `ixir()` Vite plugin's fusion calls the same recipe from a
 * generated component (`fuse.json`), which skips the shipped part's `rest_props`.
 */
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import { DIVIDER_CLASS, dividerOrientationClass } from './divider-class';
import type { DividerProps } from './types';

type Props = () => Record<string, unknown>;

/** The divider's own props, each read live through a thunk. Defaults are applied here. */
export type DividerRootInput = {
	readonly as: () => DividerProps['as'];
	readonly base: () => DividerProps['base'];
	readonly vertical: () => boolean | undefined;
	readonly transparent: () => boolean | undefined;
};

/** `id` is unused: a divider derives no part ids. Returns the shape fusion expects of a dispatching root. */
export function dividerRoot(_id: string, input: DividerRootInput, rest: Props) {
	// The orientation classes are the part's own `attrs.class` — merged after the base class and
	// before the preset, exactly where the old in-consumer `$preset` sentinel placed them — so the
	// consumer's props pass through untouched and the class takes the cached static lane.
	const el = Kernel.element(rest, {
		preset: 'divider',
		class: DIVIDER_CLASS,
		as: () => input.as() ?? 'div',
		base: input.base,
		attrs: () => ({
			class: dividerOrientationClass(input.vertical() ?? false, input.transparent() ?? false)
		})
	});
	return { bond: undefined, el, leaf: Kernel.render(el), args: undefined };
}
