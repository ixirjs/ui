<script lang="ts">
	import { containerRoot } from './recipes.svelte';
	import type { ContainerProps } from './types';

	let {
		type = 'inline-size',
		name = undefined,
		clientWidth = $bindable(0),
		clientHeight = $bindable(0),
		children = undefined,
		...restProps
	}: ContainerProps = $props();

	// No `$props.id()`: a container derives no part ids, and the call would add a hydration marker.
	const { el } = containerRoot(
		'',
		{
			type: () => type,
			name: () => name,
			size: (width, height) => {
				clientWidth = width;
				clientHeight = height;
			}
		},
		() => restProps
	);
</script>

<div {...el.attrs}>{@render children?.({ clientWidth, clientHeight })}</div>
