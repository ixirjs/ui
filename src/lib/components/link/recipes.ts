/**
 * Link as a plain function — the one definition of its `Kernel.element` config. `link.svelte` calls
 * it; the `ixir()` Vite plugin's fusion calls the same recipe from a generated component
 * (`fuse.json`), which skips the shipped part's `rest_props` and the call site's `children` closure.
 */
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { LinkProps } from './types';

type Props = () => Record<string, unknown>;

/** The link's own props, each read live through a thunk. */
export type LinkRootInput = {
	readonly as: () => LinkProps['as'];
	readonly base: () => LinkProps['base'];
};

/** `id` is unused: a link derives no part ids. Returns the shape fusion expects of a dispatching root. */
export function linkRoot(_id: string, input: LinkRootInput, rest: Props) {
	// Polymorphic by contract (`LinkProps<E, B>`), so it dispatches: `as` and `base` stay honoured.
	const el = Kernel.element(rest, {
		preset: 'link',
		class:
			'hover:text-primary/80 active:text-primary cursor-pointer underline transition-colors duration-200',
		as: () => input.as() ?? 'a',
		base: input.base
	});
	return { bond: undefined, el, leaf: Kernel.render(el), args: undefined };
}
