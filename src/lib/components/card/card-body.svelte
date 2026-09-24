<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { getPreset } from '$ixirjs/ui/preset/context.svelte';
	import { CardContext } from './bond.svelte';
	import type { CardContentProps } from './types';

	const props: CardContentProps = $props();
	// `card.content` stays the base, so a theme that never names `card.body` renders as before (and
	// keeps the static lane: an unset layer yields nothing); a theme that sets `card.body` layers on
	// top. Read once at init, because `getPreset` may read context.
	const bodyLayer = getPreset('card.body');
	const el = Kernel.element(() => props, {
		preset: 'card.content',
		class: 'card-content border-border px-4 pb-4',
		state: CardContext,
		layer: () => bodyLayer
	});
</script>

<div {...el.attrs}>{@render props.children?.()}</div>
