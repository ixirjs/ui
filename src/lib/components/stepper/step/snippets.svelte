<script module lang="ts">
	// Snippets a recipe renders through, in a module script so the shipped parts and a fused unit
	// (`fuse.json`) render the same ones. `passthrough` is `Step.Root`'s leaf: the root is renderless,
	// so its "element" renders the children and nothing else. `defaultIndicator` is the indicator's
	// content when the consumer passes none: a check once the step is completed, else its ordinal.
	import type { Snippet } from 'svelte';
	import type { StepSnippetProps } from './types';

	export { passthrough };
	export { defaultIndicator };
</script>

{#snippet passthrough(
	_el: unknown,
	children: Snippet<[StepSnippetProps]> | undefined,
	args: StepSnippetProps
)}
	{@render children?.(args)}
{/snippet}

{#snippet defaultIndicator({ step }: StepSnippetProps)}
	{@render (step.isCompleted ? completedMark : ordinal)({ step })}
{/snippet}

{#snippet completedMark(_: StepSnippetProps)}
	<svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
		<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
	</svg>
{/snippet}

{#snippet ordinal({ step }: StepSnippetProps)}
	{step.props.index + 1}
{/snippet}
