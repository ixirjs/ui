<script lang="ts">
	import { dividerRoot } from './recipes';
	import type { DividerProps } from './types';

	let {
		as = 'div',
		base = undefined,
		vertical = false,
		transparent = false,
		...restProps
	}: DividerProps = $props();

	// No `$props.id()`: a divider derives no part ids, and the call would add a hydration marker.
	const { el, leaf } = dividerRoot(
		'',
		{ as: () => as, base: () => base, vertical: () => vertical, transparent: () => transparent },
		() => restProps
	);
</script>

{@render leaf(el)}
