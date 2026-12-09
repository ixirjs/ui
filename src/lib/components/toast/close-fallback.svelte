<script module lang="ts">
	// The close button's default icon, exported so a fused unit (`fuse.json` `fallback`) renders the
	// same snippet the shipped part does.
	import { Icon } from '$ixirjs/ui/components/icon';
	import Close from '$ixirjs/ui/icons/icon-close.svelte';

	export { defaultClose };
</script>

{#snippet defaultClose()}
	<Icon class="h-full" src={Close} />
{/snippet}
