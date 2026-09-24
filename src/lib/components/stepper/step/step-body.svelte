<script lang="ts">
	import { onDestroy } from 'svelte';
	import { StepperContext } from '$ixirjs/ui/components/stepper/bond.svelte';
	import { StepContext } from './bond.svelte';
	import type { StepContentProps } from './types';

	// `base` is accepted for compatibility and not applied: `Stepper.Content` owns the element the
	// registered content renders into, exactly as it did before. `class` stays IN the rest props on
	// purpose: the live rest proxy is what gets registered, so `Stepper.Content` reads this body's
	// attributes (class included) inside its own tracked boundary — no derived object to rebuild,
	// and no re-registration (which re-keyed the content subtree) when a prop changes.
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	let { base = undefined, children = undefined, ...restProps }: StepContentProps = $props();
	const stepBond = StepContext.getOrThrow('<Step.Body /> must be used within a <Step.Root />');
	const stepperBond = StepperContext.get();

	// Register synchronously, like `Tab.Body`, so `Stepper.Content` has the active step's content
	// during SSR too — an `$effect` never runs server-side. The step's index is its keyed identity
	// and the body snippet is fixed at init, so a one-time registration is as live as the effect.
	// `onDestroy` over a teardown-only effect: client-only, no effect signal (see datagrid-row).
	// svelte-ignore state_referenced_locally
	if (stepperBond && children) {
		onDestroy(stepperBond.registerStepContent(stepBond.props.index, restProps, children));
	}
</script>

<!-- Content is teleported to Stepper.Content; nothing rendered here. -->
