<script lang="ts" generics="D">
	import { selectItem } from '$ixirjs/ui/components/select/recipes.svelte';
	import type { SelectItemProps } from './types';

	const ID = $props.id();
	// `class` and `preset` deliberately stay in restProps: the seam reads the consumer's class from
	// there and falls back to `spec.preset` when no explicit key is passed. `id` and `as` are
	// defaulted by the recipe.
	let {
		id = undefined,
		value,
		data = undefined,
		as = undefined,
		children = undefined,
		...restProps
	}: SelectItemProps<D> = $props();

	const { el, leaf, args } = selectItem<D>(
		ID,
		{ id: () => id, value: () => value, data: () => data, as: () => as },
		() => restProps
	);
</script>

{@render leaf(el, children, args)}
