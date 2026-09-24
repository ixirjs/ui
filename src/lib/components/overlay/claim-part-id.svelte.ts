import { untrack } from 'svelte';
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';

/**
 * A repeatable overlay part's element id, claimed during component init.
 *
 * The consumer's own `id` (`() => props.id`) wins, read once. Otherwise `Kernel.claimId` hands the first instance the
 * canonical `${part}-${owner.id}` and later ones a suffix; the slot is released on teardown.
 */
export function claimPartId(
	owner: { id: string },
	ownId: () => string | null | undefined,
	part: string
): string {
	const own = untrack(ownId);
	if (own) return own;
	const claimed = Kernel.claimId(owner, owner.id, part);
	$effect(() => claimed.release);
	return claimed.id;
}
