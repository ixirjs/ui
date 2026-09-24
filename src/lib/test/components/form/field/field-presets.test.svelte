<script lang="ts">
	import { Field, Form, Input } from '$ixirjs/ui';
</script>

<Form data-testid="form" presets={{ root: { class: 'layer-form' } }}>
	<Field.Root
		name="probe"
		presets={{
			root: { class: 'layer-root' },
			label: { class: 'layer-label' },
			control: { class: 'layer-control' },
			helperText: { class: 'layer-helper' },
			error: { class: 'layer-error' }
		}}
	>
		<Field.Label>Name</Field.Label>
		<Input.Root>
			<Field.Control data-testid="control" />
		</Input.Root>
		<Field.HelperText>Help</Field.HelperText>
	</Field.Root>
</Form>
