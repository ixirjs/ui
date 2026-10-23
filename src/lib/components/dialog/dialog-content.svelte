<script lang="ts" generics="E extends HtmlElementTagName = 'div', B extends Base = Base">
	import { untrack } from 'svelte';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { Base, BasePropsOf, HtmlElementTagName } from '$ixirjs/ui/authoring';
	import { DialogContext } from './bond.svelte';
	import type { DialogContentProps } from './types';
	import Surface from './dialog-content-surface.svelte';

	let { eager = false, ...props }: DialogContentProps<E, B> & BasePropsOf<B> = $props();

	const bond = DialogContext.getOrThrow('<Dialog.Content /> must be used within a <Dialog.Root />');

	// Announced here, not by the surface, so the content id resolves while the surface is deferred.
	const id =
		untrack(() => props.id as string | undefined) ?? Kernel.id(bond.id, `${bond.name}-content`);
	const detach = bond.attachPart('content', id);
	$effect(() => detach);

	// The content is built on first open, then kept, so it closes exactly as before. It was ~88% of
	// a closed dialog's mount, paid by every dialog never opened. Same rule as `Popover.Content`.
	// Closed at init means the surface mounts on an open, and its first motion run is that opening.
	// `eager` builds it at mount instead, for a consumer that reaches into it before it opens.
	let opened = untrack(() => eager);
	const late = !opened && !untrack(() => bond.isOpen);
	const live = $derived((opened ||= bond.isOpen));
</script>

{@render (live ? surface : undefined)?.()}

{#snippet surface()}
	<Surface {...props} contentId={id} {late} />
{/snippet}
