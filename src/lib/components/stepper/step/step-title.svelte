<script lang="ts">
	import { stepTitle } from './recipes';
	import type { StepTitleProps } from './types';

	// `as`/`base` stay in the props, where the recipe reads them and the Kernel keeps them off the
	// element.
	let { children = undefined, ...restProps }: StepTitleProps = $props();
	// Bound once, in the recipe: an identifier callee compiles to a direct call — no snippet block,
	// no anchor.
	const { el, leaf, args } = stepTitle(() => restProps);
</script>

{@render leaf(el, children, args)}
