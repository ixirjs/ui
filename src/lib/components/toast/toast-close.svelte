<script lang="ts">
	import { toastClose } from './recipes.svelte';
	import { defaultClose } from './close-fallback.svelte';
	import type { ToastCloseProps } from './types';

	let {
		as = 'button',
		base = undefined,
		children = undefined,
		onclick = undefined,
		onkeydown = undefined,
		...restProps
	}: ToastCloseProps = $props();

	const { el, leaf, args } = toastClose(
		() => restProps,
		undefined,
		() => ({ as, base, onclick, onkeydown })
	);
</script>

{@render leaf(el, body)}

{#snippet body()}
	{@render (children ?? defaultClose)(args)}
{/snippet}
