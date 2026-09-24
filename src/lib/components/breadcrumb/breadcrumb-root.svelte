<script lang="ts" module>
	// APG breadcrumb: a labelled navigation landmark; a consumer's `aria-label` still wins. The
	// default `<div>` takes the landmark as a role rather than becoming a `<nav>`: a `div` renders on
	// the literal leaf, any other tag through `svelte:element` at two more hydration anchors.
	const LABEL = { 'data-kind': 'breadcrumb-root', 'aria-label': 'Breadcrumb' };
	const LANDMARK = { ...LABEL, role: 'navigation' };
</script>

<script lang="ts" generics="E extends HtmlElementTagName = 'div', B extends Base = Base">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { Base, HtmlElementTagName } from '$ixirjs/ui/authoring';
	import type { BreadcrumbRootProps } from './types';

	const props: BreadcrumbRootProps<E, B> = $props();

	const el = Kernel.element(() => props, {
		preset: 'breadcrumb',
		class: 'border-border flex flex-nowrap items-center gap-1',
		as: () => props.as,
		base: () => props.base,
		attrs: () => ((props.as ?? 'div') === 'div' ? LANDMARK : LABEL)
	});
	const leaf = Kernel.render(el);
</script>

{@render leaf(el, list)}

<!-- `contents`: the root keeps laying out the items, the list only lends them list semantics. -->
{#snippet list()}
	<ol class="contents">{@render props.children?.()}</ol>
{/snippet}
