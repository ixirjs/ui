<script lang="ts">
	import { Step, Stepper, type StepperPresets } from '$ixirjs/ui/components/stepper';

	let { presets }: { presets: StepperPresets } = $props();
</script>

<Stepper.Root step={0} {presets}>
	<Stepper.Header>
		<Step.Root index={0}>
			<Step.Header><Step.Title>Account</Step.Title></Step.Header>
			<Step.Body>Body</Step.Body>
		</Step.Root>
	</Stepper.Header>
	<Stepper.Body>
		<Stepper.Content />
	</Stepper.Body>
	<Stepper.Footer>Footer</Stepper.Footer>
</Stepper.Root>
