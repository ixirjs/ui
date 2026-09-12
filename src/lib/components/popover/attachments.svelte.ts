import { createBondAttachment } from '$ixirjs/ui/components/internal/attachments.svelte';
import { PopoverContext, type PopoverBond } from './bond.svelte';
import { clickout as gclickout } from '$ixirjs/ui/attachments/clickout.svelte';
import { containsTarget } from '$ixirjs/ui/utils/dom.svelte';

export const popover = createBondAttachment<PopoverBond>(PopoverContext);

function isLabelFor(
	target: EventTarget | null,
	control: Element | null,
	controlledById: string | undefined
): boolean {
	const label = target instanceof Element ? target.closest('label') : null;
	if (!(label instanceof HTMLLabelElement)) return false;
	const labeledControl = label.control;
	return (
		labeledControl === control ||
		(!!controlledById && labeledControl?.getAttribute('aria-controls') === controlledById)
	);
}

function isTriggerFor(target: EventTarget | null, contentId: string | undefined): boolean {
	if (!contentId || !(target instanceof Element)) return false;
	const trigger = target.closest('[aria-controls]');
	return trigger?.getAttribute('aria-controls') === contentId;
}

export function clickoutPopover(onclickout?: (ev: PointerEvent, atom: PopoverBond) => void) {
	const atom = PopoverContext.get();

	return gclickout((ev: PointerEvent) => {
		if (!atom) return;

		const trigger = atom.element('trigger');
		if (
			containsTarget(trigger, ev.target) ||
			isTriggerFor(ev.target, atom.partId('content')) ||
			isLabelFor(ev.target, trigger, atom.partId('content'))
		) {
			return;
		}

		onclickout?.(ev, atom);
	});
}
