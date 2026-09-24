<script lang="ts">
	import AlertRoot from '$ixirjs/ui/components/alert/alert-root.svelte';
	import AlertTitle from '$ixirjs/ui/components/alert/alert-title.svelte';
	import AlertDescription from '$ixirjs/ui/components/alert/alert-description.svelte';
	import AlertCloseButton from '$ixirjs/ui/components/alert/alert-close.svelte';
	import type { AlertRootProps } from '$ixirjs/ui/components/alert/types';

	let {
		open = $bindable(true),
		onopenchange = undefined,
		disabled = false,
		labels = undefined,
		role = undefined,
		title = true,
		surround = 'none'
	}: Pick<AlertRootProps, 'open' | 'onopenchange' | 'disabled' | 'labels'> & {
		role?: string;
		title?: boolean;
		surround?: 'none' | 'before' | 'both';
	} = $props();
</script>

{@render (surround !== 'none' ? before : undefined)?.()}
<AlertRoot
	bind:open
	{onopenchange}
	{disabled}
	{labels}
	{...role ? { role } : {}}
	data-testid="alert"
>
	{#snippet children()}
		{@render (title ? heading : undefined)?.()}
		<AlertDescription>Something happened.</AlertDescription>
		<AlertCloseButton data-testid="alert-close" />
	{/snippet}
</AlertRoot>
{@render (surround === 'both' ? after : undefined)?.()}

{#snippet before()}
	<button data-testid="before">Before</button>
{/snippet}

{#snippet heading()}
	<AlertTitle>Heads up</AlertTitle>
{/snippet}

{#snippet after()}
	<button data-testid="after">After</button>
{/snippet}
