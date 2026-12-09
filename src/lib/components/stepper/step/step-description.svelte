<script lang="ts">
	import { stepDescription } from './recipes';
	import type { StepDescriptionProps } from './types';

	// `as`/`base` stay in the props, where the recipe reads them and the Kernel keeps them off the
	// element.
	let { children = undefined, ...restProps }: StepDescriptionProps = $props();
	// Bound once, in the recipe: an identifier callee compiles to a direct call — no snippet block,
	// no anchor.
	const { el, leaf, args } = stepDescription(() => restProps);
</script>

{@render leaf(el, children, args)}
