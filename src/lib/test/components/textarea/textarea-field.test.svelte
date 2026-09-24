<script lang="ts" module>
	import type { FieldBond } from '$ixirjs/ui/components/form/field/bond.svelte';

	export let capturedField: FieldBond | undefined;
</script>

<script lang="ts">
	import { Field, Textarea, defineSchema } from '$ixirjs/ui';

	const schema = defineSchema<string>((input) => (input ? undefined : 'Message is required'));

	function capture(field: FieldBond | undefined): string {
		capturedField = field;
		return '';
	}
</script>

<Field.Root name="message" {schema} mode="input">
	{#snippet children({ field }: { field: FieldBond | undefined })}
		{capture(field)}
		<Field.Label>Message</Field.Label>
		<Textarea.Root
			data-testid="root"
			presets={{ root: { class: 'layer-root' }, input: { class: 'layer-input' } }}
		>
			<Field.Control base={Textarea.Input} data-testid="textarea" />
		</Textarea.Root>
		<Field.Error />
	{/snippet}
</Field.Root>
