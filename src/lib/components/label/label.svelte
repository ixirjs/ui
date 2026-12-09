<script lang="ts">
	import { labelRoot } from './recipes';
	import type { LabelProps } from './types';

	let {
		for: labelfor = null,
		as = 'label',
		base = undefined,
		children = undefined,
		...restProps
	}: LabelProps = $props();

	// No `$props.id()`: a label derives no part ids, and the call would add a hydration marker.
	const { el, leaf, args } = labelRoot(
		'',
		{ for: () => labelfor, as: () => as, base: () => base },
		() => restProps
	);
</script>

{@render leaf(el, children, args)}
