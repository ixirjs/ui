<script lang="ts">
	import { Field, Input } from '$ixirjs/ui';

	let { kind = 'pin' }: { kind?: 'pin' | 'file' } = $props();
	const base = $derived(kind === 'pin' ? Input.PinControl : Input.FileControl);
</script>

<Field.Root name="probe" required>
	<Field.Label>Code</Field.Label>
	<Input.Root>
		<Field.Control {base} data-testid="probe-control" />
	</Input.Root>
	<Field.HelperText>From your authenticator</Field.HelperText>
</Field.Root>
