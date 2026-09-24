import { clickAction } from '$ixirjs/ui/attachments/event.svelte';
import { SidebarContext } from './bond.svelte';

/**
 * Attachment for the control that toggles the sidebar: toggles on click and keeps the control's
 * `aria-expanded` and `aria-controls` (the rendered `Sidebar.Content`) in step with the Bond.
 */
export function toggleSidebar(onclick?: (ev: MouseEvent) => void) {
	const bond = SidebarContext.get();
	const click = clickAction((event) => {
		bond?.stageOpenChange({ event, reason: 'trigger' });
		bond?.toggle();
	}, onclick);
	return (node: HTMLElement) => {
		$effect(() => {
			if (!bond) return;
			node.setAttribute('aria-expanded', String(bond.isOpen));
			const controls = bond.partId('content');
			if (controls) node.setAttribute('aria-controls', controls);
			else node.removeAttribute('aria-controls');
		});
		return click(node);
	};
}
