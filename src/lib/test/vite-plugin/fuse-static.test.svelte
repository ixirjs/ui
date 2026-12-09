<script lang="ts">
	// Every fused single-root family, each written the way a fusable call site is: no spread, no
	// `bind:`. The Alert is uncontrolled (`{open}`, not `bind:open`), so its close is the fused root's.
	import { Alert } from '$ixirjs/ui/components/alert';
	import { Badge } from '$ixirjs/ui/components/badge';
	import { Kbd } from '$ixirjs/ui/components/kbd';
	import { Label } from '$ixirjs/ui/components/label';
	import { Divider } from '$ixirjs/ui/components/divider';
	import type { AlertRootProps } from '$ixirjs/ui/components/alert';

	let {
		open = true,
		onopenchange = undefined,
		n = 1
	}: Pick<AlertRootProps, 'open' | 'onopenchange'> & { n?: number } = $props();
</script>

<Alert.Root {open} {onopenchange} data-testid="alert">
	<Alert.Title>Saved {n}</Alert.Title>
	<Alert.Description>Done</Alert.Description>
	<Alert.CloseButton />
</Alert.Root>
<Badge class="b">New {n}</Badge>
<Kbd>K</Kbd>
<Label for="f">Name {n}</Label>
<Divider vertical />
<Divider as="span" transparent />
