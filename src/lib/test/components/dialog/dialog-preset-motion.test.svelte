<script lang="ts">
	import { Root } from '$ixirjs/ui/components/root';
	import { Dialog } from '$ixirjs/ui/components/dialog';
	import { setPreset, type Motion } from '$ixirjs/ui/preset';

	let {
		preset,
		consumer = undefined
	}: { preset: Motion<Element>; consumer?: Motion<Element> } = $props();

	setPreset({
		'dialog.content': () => ({ motion: preset })
	});
</script>

<Root>
	<Dialog.Root open>
		{#snippet children()}
			{#if consumer}
				<Dialog.Content motion={consumer}>Body</Dialog.Content>
			{:else}
				<Dialog.Content>Body</Dialog.Content>
			{/if}
		{/snippet}
	</Dialog.Root>
</Root>
