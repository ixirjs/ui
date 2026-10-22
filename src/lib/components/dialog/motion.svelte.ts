import { type Easing } from '$ixirjs/ui/authoring';
import { dialogContentMotion } from './content-motion.svelte';

type AnimateDialogContentParams = {
	duration?: number;
	delay?: number;
	ease?: Easing | Easing[];
};

export function animateDialogContent(params: AnimateDialogContentParams = {}) {
	return dialogContentMotion(params);
}
