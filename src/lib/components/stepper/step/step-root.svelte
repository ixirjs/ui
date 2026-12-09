<script lang="ts">
	import { untrack } from 'svelte';
	import { stepRoot } from './recipes';
	import type { StepRootProps } from './types';

	const ID = $props.id();

	// Step.Root is renderless (registration-only — it renders `children`, not an element), so there is
	// no host element to forward the inherited RenderProps (class/preset/…) onto; they're intentionally unused.
	// eslint-disable-next-line svelte/no-unused-props
	let {
		index,
		disabled = false,
		completed = false,
		optional = false,
		children = undefined,
		factory = undefined
	}: StepRootProps = $props();

	// `factory` is read once, at init, by design. `leaf` renders the children alone.
	const { bond, el, leaf, args } = stepRoot(ID, {
		index: () => index,
		disabled: () => disabled,
		completed: () => completed,
		optional: () => optional,
		factory: untrack(() => factory)
	});
	export const getBond = () => bond;
</script>

{@render leaf(el, children, args)}
