<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { createAttachmentKey } from 'svelte/attachments';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { componentBase } from '$ixirjs/ui/authoring';
	import { FORWARD_BODY_ARG, branchForMode } from '$ixirjs/ui/kernel/element-render.svelte';
	import CustomRenderer from '$ixirjs/ui/test/components/atom/custom-renderer.test.svelte';
	let {
		kind = 'first',
		title = 'before',
		forward = false,
		legacy = false,
		onattach = () => {},
		ondetach = () => {}
	}: {
		kind?: 'first' | 'second' | 'component';
		title?: string;
		forward?: boolean;
		legacy?: boolean;
		onattach?: () => void;
		ondetach?: () => void;
	} = $props();
	const attachment = createAttachmentKey();
	const el = Kernel.element(() => ({ title }), {
		class: 'snippet-probe',
		base: () =>
			kind === 'component'
				? componentBase(CustomRenderer)
				: { kind: 'snippet', snippet: kind === 'first' ? first : second },
		attrs: {
			[attachment]: () => {
				onattach();
				return () => ondetach();
			}
		}
	});
	const leaf = untrack(() => legacy)
		? (branchForMode('renderer') as unknown as ReturnType<typeof Kernel.render>)
		: Kernel.render(el);
	type Props = { children?: Snippet<[unknown]>; [key: string | symbol]: unknown };
</script>

{@render leaf(el, body, forward ? FORWARD_BODY_ARG : 'fixed')}

{#snippet body(value: unknown)}
	<span>{String(value ?? 'none')}</span>
{/snippet}
{#snippet first({ children, ...attrs }: Props)}
	<div {...attrs} data-renderer="first">{@render children?.('from-first')}</div>
{/snippet}
{#snippet second({ children, ...attrs }: Props)}
	<section {...attrs} data-renderer="second">{@render children?.('from-second')}</section>
{/snippet}
