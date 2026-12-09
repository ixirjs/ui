<script lang="ts" generics="E extends HtmlElementTagName = 'div', B extends Base = Base">
	import {
		MODAL_BACKDROP_CLASS,
		MODAL_BACKDROP_OPEN_CLASS
	} from '$ixirjs/ui/components/overlay/modal-backdrop';
	import { untrack } from 'svelte';
	import { ActivePortal, PortalSurface } from '$ixirjs/ui/components/portal';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { Base, BasePropsOf, HtmlElementTagName } from '$ixirjs/ui/authoring';
	import { modalRootAttrs, useModalSurface } from '$ixirjs/ui/components/overlay/behavior.svelte';
	import { PopoverDialogContext } from './bond.svelte';
	import type { PopoverDialogContentProps } from './types';

	let {
		class: klass = '',
		preset = undefined,
		type = 'modal' as 'modal' | 'non-modal',
		'z-index': zindex = 0,
		portal = undefined,
		children = undefined,
		onclick = undefined,
		onkeydown = undefined,
		...restProps
	}: PopoverDialogContentProps<E, B> & BasePropsOf<B> = $props();

	const bond = PopoverDialogContext.getOrThrow(
		'<PopoverDialog.Dialog /> must be used within a <PopoverDialog.Root />'
	);

	// The surface element, captured reactively: the modal effects (inert siblings) need it, and the
	// portal surface renders it only once its sink has resolved — after this component's first effect.
	const rootId =
		untrack(() => restProps.id as string | undefined) ?? Kernel.id(bond.id, `${bond.name}-root`);
	const surface = useModalSurface(bond, {
		id: rootId,
		onkeydown: () => onkeydown as ((event: KeyboardEvent) => void) | undefined,
		onclick: () => onclick,
		backdrop: () => type === 'modal'
	});
</script>

<!-- Handed to `PortalSurface` — another component — so the modal projection is passed literally. -->
<PortalSurface
	{@attach surface.captureRoot}
	owner={bond}
	band="modal"
	as="dialog"
	{portal}
	z-index={zindex}
	preset={preset ?? 'popover-dialog'}
	presetLayer={bond.props.presets?.root}
	class={[MODAL_BACKDROP_CLASS, bond.isOpen && MODAL_BACKDROP_OPEN_CLASS, '$preset', klass]}
	id={rootId}
	{...modalRootAttrs(bond)}
	onclick={surface.onclick}
	onkeydown={surface.onkeydown}
	{...restProps}
>
	<ActivePortal {portal}>
		{@render children?.({ popoverDialog: bond })}
	</ActivePortal>
</PortalSurface>
