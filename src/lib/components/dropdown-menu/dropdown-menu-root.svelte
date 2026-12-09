<script lang="ts">
	import { dropdownMenuRoot } from './recipes.svelte';
	import type { DropdownMenuRootProps } from './types';

	const ID = $props.id();

	let {
		open = $bindable(false),
		disabled = false,
		placements = ['bottom-start', 'bottom-end', 'top-start', 'top-end', 'bottom', 'top'],
		placement = 'bottom',
		offset = 2,
		position = 'absolute',
		portal = undefined,
		presets = undefined,
		onopenchange = undefined,
		children = undefined
	}: DropdownMenuRootProps = $props();

	const { bond } = dropdownMenuRoot(ID, {
		open: () => open,
		disabled: () => disabled,
		placements: () => placements,
		placement: () => placement,
		offset: () => offset,
		position: () => position,
		portal: () => portal,
		presets: () => presets,
		onopenchange: () => onopenchange,
		setOpen: (next) => (open = next)
	});

	export const getBond = () => bond;
</script>

{@render children?.({ popover: bond })}
