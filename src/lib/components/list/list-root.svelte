<script lang="ts">
	import { listRoot } from './recipes';
	import type { ListRootProps } from './types';

	let {
		as = 'ul',
		base = undefined,
		presets = undefined,
		children = undefined,
		...restProps
	}: ListRootProps = $props();

	// No `$props.id()`: a list derives no part ids, and the call would add a hydration marker.
	// Polymorphic by contract (`ListRootProps<E, B>`), so it dispatches: `as` and `base` stay honoured.
	const { el, leaf } = listRoot(
		'',
		{ presets: () => presets, as: () => as, base: () => base },
		() => restProps
	);
</script>

{@render leaf(el, children)}
