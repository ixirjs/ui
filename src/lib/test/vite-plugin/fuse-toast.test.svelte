<script lang="ts">
	// Fusion's Toast cases: a full toast (its Close renders from the call site, reading the root's
	// Bond from context), Toaster-style items in a loop with a literal `open` the toast closes itself
	// and a close with its own content and handler, a closed toast, and a toast fusion refuses
	// (`bind:open`).
	import { Toast } from '$ixirjs/ui/components/toast';

	let {
		name = 'report.pdf',
		items = ['a', 'b'],
		onopenchange = undefined,
		onclick = undefined
	}: {
		name?: string;
		items?: string[];
		onopenchange?: ((open: boolean) => void) | undefined;
		onclick?: ((event: MouseEvent) => void) | undefined;
	} = $props();
	let bound = $state(true);
	export const getBound = () => bound;
</script>

<Toast.Root data-testid="full">
	<Toast.Title>Saved</Toast.Title>
	<Toast.Description>Your file {name} is ready.</Toast.Description>
	<Toast.Close data-testid="full-close" />
</Toast.Root>
<ol aria-live="polite">
	{#each items as item (item)}
		<Toast.Root open politeness="off" data-testid="item-{item}" {onopenchange}>
			<Toast.Title as="h4">Item {item}</Toast.Title>
			<Toast.Close data-testid="close-{item}" {onclick}>Dismiss {item}</Toast.Close>
		</Toast.Root>
	{/each}
</ol>
<Toast.Root open={false} politeness="assertive">
	<Toast.Description>Hidden</Toast.Description>
</Toast.Root>
<Toast.Root bind:open={bound}>
	<Toast.Title>Refused</Toast.Title>
</Toast.Root>
