<script module lang="ts">
	// The error's default message, exported so a fused unit (`fuse.json` `fallback`) renders the
	// same snippet the shipped part does. Consumers who want every message iterate `field.errors`
	// themselves; one line is the common case.
	import type { FieldBond } from './bond.svelte';

	export { defaultMessage };
</script>

{#snippet defaultMessage({ field }: { field: FieldBond })}
	{field.errors[0]?.message ?? ''}
{/snippet}
