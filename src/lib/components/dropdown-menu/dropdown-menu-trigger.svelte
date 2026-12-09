<script lang="ts" generics="T extends HtmlElementTagName = 'button', B extends Base = Base">
	import type { Base, HtmlElementTagName } from '$ixirjs/ui/authoring';
	import { dropdownMenuTrigger } from './recipes.svelte';
	import type { DropdownMenuTriggerProps } from './types';

	let {
		as = 'button' as T,
		children = undefined,
		...restProps
	}: DropdownMenuTriggerProps<T, B> = $props();

	const { el, leaf, args } = dropdownMenuTrigger(
		() => restProps,
		undefined,
		undefined,
		() => as
	);
</script>

{@render leaf(el, children, args)}
