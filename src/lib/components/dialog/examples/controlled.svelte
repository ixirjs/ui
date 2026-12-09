<script lang="ts">
	import { Dialog } from '@ixirjs/ui/components/dialog';
	import { Button } from '@ixirjs/ui/components/button';

	// The controlled contract: `bind:open` stays yours, and `onopenchange` reports every commit —
	// including ones the library makes itself (Escape, press outside), with the reason.
	let open = $state(false);
	let lastChange = $state('');
</script>

<div class="flex flex-col items-center gap-3">
	<Button onclick={() => (open = true)}>Open dialog</Button>
	<code class="text-muted-foreground font-mono text-xs"
		>open: {String(open)}{lastChange ? ` · last change: ${lastChange}` : ''}</code
	>
</div>

<Dialog.Root
	bind:open
	onopenchange={(next, { reason }) => {
		lastChange = `${next ? 'opened' : 'closed'} via ${reason ?? 'state'}`;
	}}
>
	{#snippet children({ dialog })}
		<Dialog.Content>
			<Dialog.Header>
				<h2 class="text-foreground text-lg font-semibold">Controlled dialog</h2>
				<Dialog.CloseButton class="ml-auto" />
			</Dialog.Header>
			<Dialog.Body class="text-muted-foreground text-sm">
				<p>
					Close it with the button, the ×, Escape, or a press outside — the readout above reports
					each reason through <code class="font-mono text-xs">onopenchange</code>.
				</p>
			</Dialog.Body>
			<Dialog.Footer class="flex justify-end gap-2">
				<Button variant="outline" onclick={() => dialog.close()}>Cancel</Button>
				<Button onclick={() => dialog.close()}>Save changes</Button>
			</Dialog.Footer>
		</Dialog.Content>
	{/snippet}
</Dialog.Root>
