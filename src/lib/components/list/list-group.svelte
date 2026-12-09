<script lang="ts">
	import { listGroup } from './recipes';
	import type { ListGroupProps } from './types';

	// `as`/`base` stay in the props, where the recipe reads them and the Kernel keeps them off the
	// element. Polymorphic by contract (`ListGroupProps<E, B>`), so it dispatches.
	let { children = undefined, ...restProps }: ListGroupProps = $props();
	const { el, leaf } = listGroup(() => restProps);
</script>

{@render leaf(el, children)}
