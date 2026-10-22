/**
 * The content's driver, with the one option the published `animateDialogContent` does not take:
 * `late`, for content `Dialog.Content` mounts on its first open. Internal, so the published
 * declaration stays as it was.
 */
import { animate, DURATION, type Easing } from '$ixirjs/ui/authoring';
import { DialogContext } from './bond.svelte';

type DialogContentMotionParams = {
	duration?: number;
	delay?: number;
	ease?: Easing | Easing[];
	/** The content mounts on its first open (`Dialog.Content` defers it): that run is the opening. */
	late?: boolean;
};

export function dialogContentMotion(params: DialogContentMotionParams = {}) {
	const { duration = DURATION.fast / 1000, delay = 0, ease = 'easeInOut', late = false } = params;

	let mounted = late;
	let first = true;

	return (node: HTMLElement) => {
		// Read bond inside the callback so it works outside component init
		const bond = DialogContext.getOptional();

		const isOpen = bond?.props.open ?? false;

		const triggerElement = bond?.element('trigger');

		if (triggerElement) {
			node.style.transform = '';

			const triggerRect = triggerElement.getBoundingClientRect();
			const nodeRect = node.getBoundingClientRect();

			const scaleX = triggerRect.width / nodeRect.width;
			const scaleY = triggerRect.height / nodeRect.height;

			const x = triggerRect.x - nodeRect.x;
			const y = triggerRect.y - nodeRect.y;

			const transformOriginX = triggerRect.x < nodeRect.x + nodeRect.width / 2 ? 'left' : 'right';

			node.style.transformOrigin = `${transformOriginX} top`;

			animate(
				node,
				{
					scaleX: isOpen ? [scaleX, 1] : [1, scaleX],
					scaleY: isOpen ? [scaleY, 1] : [1, scaleY],
					translateX: isOpen ? [`${x}px`, '0px'] : ['0px', `${x}px`],
					translateY: isOpen ? [`${y}px`, '0px'] : ['0px', `${y}px`],
					opacity: +isOpen
				},
				{
					duration: duration * +mounted,
					ease,
					delay
				}
			);

			mounted = true;
		} else {
			animate(
				node,
				// A late first run opens from the closed scale a mounted-closed dialog would sit at.
				{ scale: late && first && isOpen ? [0.9, 1] : 0.9 + 0.1 * +isOpen, opacity: +isOpen },
				{
					duration,
					ease,
					delay
				}
			);
		}
		first = false;
	};
}
