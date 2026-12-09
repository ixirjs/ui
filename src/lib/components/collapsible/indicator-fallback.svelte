<script module lang="ts">
	// The indicator's default arrow, exported so a fused unit (`fuse.json` `fallback`) renders the
	// same snippet the shipped part does.
	import { Icon } from '$ixirjs/ui/components/icon';
	import IconArrowDown from '$ixirjs/ui/icons/icon-arrow-down.svelte';

	export { defaultIndicator };
</script>

{#snippet defaultIndicator()}
	<Icon src={IconArrowDown} />
{/snippet}
