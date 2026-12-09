/**
 * Label as a plain function — the one definition of its `Kernel.element` config. `label.svelte`
 * calls it; the `ixir()` Vite plugin's fusion calls the same recipe from a generated component
 * (`fuse.json`), which skips the shipped part's `rest_props` and the call site's `children` closure.
 */
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { LabelProps } from './types';

type Props = () => Record<string, unknown>;

/** The label's own props, each read live through a thunk. Defaults are applied here. */
export type LabelRootInput = {
	readonly for: () => LabelProps['for'];
	readonly as: () => LabelProps['as'];
	readonly base: () => LabelProps['base'];
};

const ARGS = {};

/** `id` is unused: a label derives no part ids. Returns the shape fusion expects of a dispatching root. */
export function labelRoot(_id: string, input: LabelRootInput, rest: Props) {
	// Polymorphic by contract (`LabelProps<E, B>`), so it dispatches: `as` and `base` stay honoured.
	const el = Kernel.element(rest, {
		preset: 'label',
		class: 'font-medium',
		as: () => input.as() ?? 'label',
		base: input.base,
		attrs: () => ({ for: input.for() ?? null })
	});
	return { bond: undefined, el, leaf: Kernel.render(el), args: ARGS };
}
