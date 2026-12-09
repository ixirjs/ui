<script lang="ts" generics="E extends HtmlElementTagName = 'div', B extends Base = Base">
	import { type Base, type BasePropsOf, type HtmlElementTagName } from '$ixirjs/ui/authoring';
	import { listDivider } from './recipes';
	import type { ListDividerProps } from './types';

	let {
		// swallowed: a divider has no children slot; kept out of the props spread
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		children = undefined,
		...restProps
	}: ListDividerProps<E, B> & BasePropsOf<B> = $props();

	// Polymorphic (`as`/`base`), so it dispatches like `Divider` does. `as`, `base`, `vertical` and
	// `transparent` stay in the props, where the recipe reads them; none reaches the element.
	const { el, leaf, args } = listDivider(() => restProps);
</script>

{@render leaf(el, undefined, args)}
