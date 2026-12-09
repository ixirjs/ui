<script lang="ts">
	// Fusion's Field cases: a plain field, a bound control (`bind:value`, fused through the recipe's
	// third argument), a field the form marks invalid (the gated Error with its default message),
	// one with consumer error content and a retagged label, a field holding another family's parts
	// (rendered from the call site, reading the Bond from context), and a field fusion refuses
	// (`bind:this` on the root).
	import { Field, Form } from '$ixirjs/ui/components/form';
	import { Input } from '$ixirjs/ui/components/input';

	let { initial = 'ada' }: { initial?: string } = $props();
	// svelte-ignore state_referenced_locally
	let name = $state(initial);
	let ref: unknown = $state();
	export const getName = () => name;
	export const getRef = () => ref;
	const errors = { email: ['Bad email'], phone: ['Bad phone'] };
</script>

<Form {errors}>
	<Field.Root name="plain">
		<Field.Label>Plain</Field.Label>
		<Field.Control data-testid="plain" />
		<Field.HelperText>Help</Field.HelperText>
		<Field.Error />
	</Field.Root>
	<Field.Root name="name" required>
		<Field.Label>Name {name.length}</Field.Label>
		<Field.Control base={Input.TextControl} bind:value={name} data-testid="bound" />
	</Field.Root>
	<Field.Root name="email" disabled class="wide">
		<Field.Label>Email</Field.Label>
		<Field.Control value="x@y" />
		<Field.Error />
	</Field.Root>
	<Field.Root name="phone">
		<Field.Label as="span">Phone</Field.Label>
		<Field.Control />
		<Field.Error class="err">Phone is wrong</Field.Error>
	</Field.Root>
	<Field.Root name="nested">
		<Field.Label>Nested</Field.Label>
		<Input.Root>
			<Field.Control base={Input.TextControl} data-testid="nested" />
		</Input.Root>
	</Field.Root>
	<Field.Root name="refused" bind:this={ref}>
		<Field.Control />
	</Field.Root>
</Form>
