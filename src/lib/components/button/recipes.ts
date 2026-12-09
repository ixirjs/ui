/**
 * Button as a plain function — the one definition of its `Kernel.element` config. `button.svelte`
 * calls it; the `ixir()` Vite plugin's fusion calls the same recipe from a generated component
 * (`fuse.json`), which skips the shipped part's `rest_props` and the call site's `children` closure.
 */
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { ButtonProps } from './types';

type Props = () => Record<string, unknown>;

/** The button's own props, each read live through a thunk. */
export type ButtonRootInput = {
	readonly type: () => ButtonProps['type'];
	readonly as: () => ButtonProps['as'];
	readonly base: () => ButtonProps['base'];
};

/** `id` is unused: a button derives no part ids. Returns the shape fusion expects of a dispatching root. */
export function buttonRoot(_id: string, input: ButtonRootInput, rest: Props) {
	const as = () => input.as() ?? 'button';
	// Dispatches rather than writing a literal `<button>`: the docs render it as `<a>` through `as`,
	// and `base` stays available to a consumer. `type="button"` is a default only for a `<button>`:
	// on an `<a>` it would be a bogus MIME hint, so another tag gets `type` only when one is passed.
	// `disabled` is a form-control attribute: on any other tag the kit would write `disabled="false"`,
	// the `:disabled` style never matches, and the href still navigates. So a non-button gets
	// aria-disabled + a `data-disabled` style hook and loses its href; a `<button>` keeps the native one.
	const props: Props = () => {
		const r = rest();
		if (as() === 'button' || !('disabled' in r)) return r;
		const { disabled, href, ...others } = r;
		return disabled
			? { ...others, 'aria-disabled': true, 'data-disabled': '' }
			: href === undefined
				? others
				: { ...others, href };
	};
	const el = Kernel.element(props, {
		preset: 'button',
		class:
			'button border-border disabled:bg-muted disabled:text-muted-foreground data-[disabled]:bg-muted data-[disabled]:text-muted-foreground w-fit cursor-pointer rounded-md px-3 py-2 transition-colors duration-200',
		as,
		base: input.base,
		attrs: () => {
			const type = input.type();
			return as() === 'button' ? { type: type ?? 'button' } : type ? { type } : {};
		}
	});
	return { bond: undefined, el, leaf: Kernel.render(el), args: undefined };
}
