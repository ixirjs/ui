<script lang="ts">
	// ONE card, its four parts fused into one component: what a call-site compiler could emit for a
	// static `<Card.Root><Card.Header><Card.Title/></Card.Header><Card.Body/></Card.Root>` subtree.
	// Same Bond, same context share, same four `Kernel.element` calls, preset keys, classes and ARIA
	// wiring as the shipped parts; only the three inner component boundaries are gone. A ceiling
	// probe for the fusion idea, not a shipped shape.
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { CardBond, CardContext } from '$ixirjs/ui/components/card/bond.svelte';
	import { getPreset } from '$ixirjs/ui/preset/context.svelte';

	let { i, tint = '' }: { i: number | string; tint?: string } = $props();

	const ID = $props.id();
	const card = CardContext.share(
		CardBond.create({
			get id() {
				return ID;
			},
			disabled: false,
			clickable: false
		})
	);
	const rootProps = {
		get class() {
			return tint;
		}
	};
	const none = {};
	const titleId = Kernel.id(card.id, 'card-title');
	card.titleId = titleId;
	const bodyLayer = getPreset('card.body');

	const root = Kernel.element(() => rootProps, {
		preset: 'card',
		class: 'card bg-card border-border flex flex-col overflow-clip rounded-lg border shadow-sm',
		state: card,
		attrs: () => ({ id: card.rootId, 'aria-labelledby': card.titleId })
	});
	const header = Kernel.element(() => none, {
		preset: 'card.header',
		class: 'card-header border-border flex flex-col space-y-1.5 px-4 py-4',
		state: card
	});
	const title = Kernel.element(() => none, {
		preset: 'card.title',
		class: 'card-title border-border text-lg leading-none font-semibold tracking-tight',
		state: card,
		attrs: () => ({ id: titleId })
	});
	const body = Kernel.element(() => none, {
		preset: 'card.content',
		class: 'card-content border-border px-4 pb-4',
		state: card,
		layer: () => bodyLayer
	});
</script>

<div {...root.attrs}>
	<div {...header.attrs}><h3 {...title.attrs}>Title {i}</h3></div>
	<div {...body.attrs}>Body {i}</div>
</div>
