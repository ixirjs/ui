<script
	lang="ts"
	generics="T = unknown, E extends HtmlElementTagName = 'li', B extends Base = Base"
>
	import type { Base, BasePropsOf, HtmlElementTagName } from '$ixirjs/ui/authoring';
	import { comboboxItem } from './recipes.svelte';
	import type { ComboboxItemProps } from './types';

	const ID = $props.id();
	// `class` and `preset` stay in restProps: the seam reads the consumer's class from there and
	// falls back to `spec.preset` — so the key is still `preset ?? 'combobox.item'`. `id`, `value`
	// and `as` are defaulted by the recipe.
	let {
		id = undefined,
		value = undefined,
		data = undefined,
		as = undefined,
		children = undefined,
		...restProps
	}: ComboboxItemProps<T, E, B> & BasePropsOf<B> = $props();

	const { el, leaf, args } = comboboxItem<T>(
		ID,
		{ id: () => id, value: () => value, data: () => data, as: () => as },
		() => restProps
	);
</script>

{@render leaf(el, children, args)}
