<!--
	Test-only fixture for the `createPresentation` browser view contract
	(`presentation.svelte.spec.ts`). The view must be constructed during component
	initialization: `getPreset()` may route through a context read once a preset has
	been installed anywhere in the module graph, which is illegal outside a component.

	Counting fold evaluations happens through the `onfold` callback, not through a
	component-local counter: writing a plain `let` inside the derived triggers the
	compiler's `non_reactive_update` warning, and writing `$state` inside it is
	forbidden (`state_unsafe_mutation`). Every axis runs exactly once per fold
	evaluation, so the class-axis hook reports the fold-run count.
-->
<script lang="ts">
	import { createPresentation } from '$ixirjs/ui/kernel/presentation.svelte';

	let {
		theme = 'dark',
		onfold
	}: {
		theme?: string;
		onfold?: () => void;
	} = $props();

	const snapshot = createPresentation({
		class: () => {
			onfold?.();
			return theme;
		},
		restProps: () => ({ 'data-tracked': theme })
	});
</script>

<div data-testid="view" class={snapshot.class} {...snapshot.attrs}></div>
