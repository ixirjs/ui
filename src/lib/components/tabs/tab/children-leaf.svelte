<script module lang="ts">
	// The leaf of a part that owns no element (`Tab.Root`): it renders the children alone, so the
	// shipped part and a fused unit (`fuse.json` `dispatch`) both write `{@render leaf(el, children,
	// args)}` — one render tag, the same `<!---->` and anchor as `{@render children?.(args)}`.
	import type { Snippet } from 'svelte';

	export { childrenLeaf };
</script>

{#snippet childrenLeaf(
	_el: unknown,
	children: Snippet<[never]> | undefined,
	args: Record<string, unknown>
)}
	{@render children?.(args as never)}
{/snippet}
