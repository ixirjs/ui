<script lang="ts">
	import { buttonRoot } from './recipes';
	import type { ButtonProps } from './types';

	let {
		type = undefined,
		as = 'button',
		base = undefined,
		children = undefined,
		...restProps
	}: ButtonProps = $props();

	// No `$props.id()`: a button derives no part ids, and the call would add a hydration marker.
	const { el, leaf } = buttonRoot(
		'',
		{ type: () => type, as: () => as, base: () => base },
		() => restProps
	);
</script>

{@render leaf(el, children)}
