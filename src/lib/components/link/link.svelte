<script lang="ts">
	import { linkRoot } from './recipes';
	import type { LinkProps } from './types';

	let { as = 'a', base = undefined, children = undefined, ...restProps }: LinkProps = $props();

	// No `$props.id()`: a link derives no part ids, and the call would add a hydration marker.
	const { el, leaf } = linkRoot('', { as: () => as, base: () => base }, () => restProps);
</script>

{@render leaf(el, children)}
