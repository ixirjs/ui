/**
 * Kbd as a plain function — the one definition of its `Kernel.element` config. `kbd.svelte` calls
 * it; the `ixir()` Vite plugin's fusion calls the same recipe from a generated component
 * (`fuse.json`). `Shortcut` does not fuse: with no children it renders its own keys, which a fused
 * literal root cannot.
 */
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';

type Props = () => Record<string, unknown>;

/** `id` and `input` are unused: a key derives no part ids and owns no props. Returns `{ bond, el }`. */
export function kbdRoot(_id: string, _input: object, rest: Props) {
	const el = Kernel.element(rest, {
		preset: 'kbd',
		class:
			'kbd border-border bg-muted text-foreground inline-flex items-center justify-center rounded-md border px-1.5 py-0.5 font-mono text-xs font-medium shadow-[inset_0_-1px_0] shadow-black/10'
	});
	return { bond: undefined, el };
}
