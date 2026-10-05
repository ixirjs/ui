<script lang="ts">
	import { BROWSER } from 'esm-env';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { TreeContext } from './bond.svelte';
	import type { TreeHeaderProps } from './types';

	let { children = undefined, ...restProps }: TreeHeaderProps = $props();
	const bond = TreeContext.getOrThrow('<Tree.Header /> must be used within a <Tree.Root />');
	const owner = bond.keyboardOwner;

	// The treeitem's id, written here so the root (`aria-labelledby`) and the body
	// (`aria-labelledby`) can name it — and so the keyboard model can list this node.
	const id = Kernel.id(bond.id, 'tree-header');
	bond.headerId = id;

	// A consumer's handler composes before these and cancels them by preventing default.
	function onpointerdown(event: PointerEvent) {
		if (event.defaultPrevented || event.button > 0 || event.isPrimary === false) return;
		if (bond.isDisabled) return;
		bond.stageOpenChange({ event, reason: 'trigger' });
		bond.toggle();
	}
	function onkeydown(event: KeyboardEvent) {
		if (event.defaultPrevented) return;
		// Expand/collapse follow the reading direction: in RTL, Left is "into" and Right is "out of".
		const horizontal = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
		const rtl = horizontal && getComputedStyle(event.currentTarget as Element).direction === 'rtl';
		const key = rtl ? (event.key === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft') : event.key;
		if (key === 'Enter' || key === ' ') {
			if (event.repeat) return;
			event.preventDefault();
			if (bond.isDisabled) return;
			bond.stageOpenChange({ event, reason: 'trigger' });
			bond.toggle();
			return;
		}
		// Horizontal arrows on a tree are expand/collapse, not "move the highlight"; vertical arrows
		// and Home/End walk the owner's visible treeitems.
		if (key === 'ArrowRight') {
			if (!bond.isOpen && bond.hasChildren) bond.open();
			else if (bond.isOpen) owner.focusNode(bond.firstChildHeaderId);
			else return;
		} else if (key === 'ArrowLeft') {
			if (bond.isOpen) bond.close();
			else owner.focusNode(bond.parentHeaderId);
		} else if (!owner.move(key)) return;
		event.preventDefault();
	}
	function onfocus() {
		owner.notifyFocused(id);
	}

	// Gated: the owner's focused id moves on every arrow, so only the two headers whose boolean
	// flipped re-resolve, not every visible treeitem.
	const isTabStop = $derived(owner.focusedId === id);

	const el = Kernel.element(() => restProps, {
		preset: 'tree.header',
		class: 'cursor-pointer',
		state: bond,
		layer: () => bond.props.presets?.header,
		attrs: () => {
			const disabled = bond.isDisabled;
			// Roving tabindex over the visible treeitems — exactly one node is in the tab order.
			const attrs: Record<string, unknown> = {
				id,
				tabindex: disabled || !isTabStop ? -1 : 0,
				role: 'treeitem',
				// Fixed per node. Set size and position are left to the accessibility tree: with the
				// body owned here and nested wrappers `role="none"`, each group's children are exactly
				// its treeitems, which browsers count themselves. Writing them would make every sibling
				// re-render on each registration — the `bench:growth` defect class.
				'aria-level': bond.level,
				// The group is a DOM sibling; owning it nests it under this treeitem, as APG's does.
				'aria-owns': bond.bodyId,
				'aria-controls': bond.bodyId,
				// Only an expandable node carries it: one with a `Tree.Body`, which writes `bodyId` at
				// its init — this node's own state, so no sibling re-renders. The body inits after this
				// header, so the server cannot know yet and keeps emitting it; the client drops it from
				// a leaf once hydrated.
				'aria-expanded': bond.bodyId || !BROWSER ? bond.isOpen : undefined,
				onpointerdown,
				onkeydown,
				onfocus
			};
			if (disabled) {
				attrs.disabled = true;
				attrs['aria-disabled'] = 'true';
			}
			return attrs;
		}
	});
</script>

<div {...el.attrs}>{@render children?.({ tree: bond })}</div>
