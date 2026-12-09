<script lang="ts">
	import { listTitle } from './recipes';
	import type { ListTitleProps } from './types';

	// `as`/`base` stay in the props, where the recipe reads them and the Kernel keeps them off the
	// element. Polymorphic by contract (`ListTitleProps<E, B>`), so it dispatches.
	let { children = undefined, ...restProps }: ListTitleProps = $props();
	const { el, leaf } = listTitle(() => restProps);
</script>

{@render leaf(el, children)}
