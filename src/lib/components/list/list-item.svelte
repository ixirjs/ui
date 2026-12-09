<script lang="ts">
	import { listItem } from './recipes';
	import type { ListItemProps } from './types';

	// `as`/`base` stay in the props, where the recipe reads them and the Kernel keeps them off the
	// element. Polymorphic by contract (`ListItemProps<E, B>`), so it dispatches.
	let { children = undefined, ...restProps }: ListItemProps = $props();
	const { el, leaf } = listItem(() => restProps);
</script>

{@render leaf(el, children)}
