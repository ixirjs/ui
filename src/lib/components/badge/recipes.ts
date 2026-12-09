/**
 * Badge as a plain function — the one definition of its `Kernel.element` config. `badge.svelte`
 * calls it; the `ixir()` Vite plugin's fusion calls the same recipe from a generated component
 * (`fuse.json`), which skips the shipped part's props proxy and the call site's `children` closure.
 */
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';

type Props = () => Record<string, unknown>;

/** `id` and `input` are unused: a badge derives no part ids and owns no props. Returns `{ bond, el }`. */
export function badgeRoot(_id: string, _input: object, rest: Props) {
	const el = Kernel.element(rest, {
		preset: 'badge',
		class:
			'bg-foreground/10 border-border text-foreground inline-flex h-auto w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-medium'
	});
	return { bond: undefined, el };
}
