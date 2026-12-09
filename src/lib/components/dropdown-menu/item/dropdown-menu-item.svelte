<script lang="ts">
	import { dropdownMenuItem } from '$ixirjs/ui/components/dropdown-menu/recipes.svelte';
	import type { DropdownMenuItemProps } from './types';

	const ID = $props.id();
	// `class` and `preset` deliberately stay in restProps: the seam reads the consumer's class from
	// there (pulling it out would drop it from the composed array) and falls back to `spec.preset`.
	// `id` and `as` are defaulted by the recipe.
	let {
		id = undefined,
		disabled = undefined,
		as = undefined,
		children = undefined,
		...restProps
	}: DropdownMenuItemProps = $props();

	const { el, leaf, args } = dropdownMenuItem(
		ID,
		{ id: () => id, disabled: () => disabled, as: () => as },
		() => restProps
	);

	export function getController() {
		return args.menuItem;
	}
</script>

{@render leaf(el, children, args)}
