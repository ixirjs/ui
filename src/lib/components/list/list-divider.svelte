<script lang="ts" generics="E extends HtmlElementTagName = 'div', B extends Base = Base">
	import { type Base, type BasePropsOf, type HtmlElementTagName } from '$ixirjs/ui/authoring';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import {
		DIVIDER_CLASS,
		dividerOrientationClass
	} from '$ixirjs/ui/components/divider/divider-class';
	import type { ListDividerProps } from './types';

	let {
		as = 'div',
		base = undefined,
		vertical = false,
		transparent = false,
		// swallowed: a divider has no children slot; kept out of the props spread
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		children = undefined,
		...restProps
	}: ListDividerProps<E, B> & BasePropsOf<B> = $props();

	// Renders the divider element itself rather than mounting `<Divider>` (one boundary and a props
	// spread less per list). The list's tighter margin rides the part's own class, after the
	// divider's orientation classes; a consumer `preset` still replaces `list.divider`.
	const el = Kernel.element(() => restProps, {
		preset: 'list.divider',
		class: DIVIDER_CLASS,
		as: () => as,
		base: () => base,
		attrs: () => ({
			class: `${dividerOrientationClass(vertical, transparent)} ${vertical ? 'mx-1' : 'my-1'}`
		})
	});
	// Polymorphic (`as`/`base`), so it dispatches like `Divider` does.
	const leaf = Kernel.render(el);
</script>

{@render leaf(el)}
