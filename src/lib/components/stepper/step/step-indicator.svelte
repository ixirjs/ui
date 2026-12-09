<script lang="ts">
	import { stepIndicator } from './recipes';
	import { defaultIndicator } from './snippets.svelte';
	import type { StepIndicatorProps } from './types';

	// `as`/`base` stay in the props, where the recipe reads them and the Kernel keeps them off the
	// element.
	let { children = undefined, ...restProps }: StepIndicatorProps = $props();
	// Bound once, in the recipe: an identifier callee compiles to a direct call — no snippet block,
	// no anchor.
	const { el, leaf, args } = stepIndicator(() => restProps);
</script>

{@render leaf(el, children ? consumerIndicator : defaultIndicator, args)}

{#snippet consumerIndicator()}
	{@render children?.(args)}
{/snippet}
