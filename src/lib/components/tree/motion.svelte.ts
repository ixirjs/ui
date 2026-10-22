import { type Easing } from '$ixirjs/ui/authoring';
import { treeBodyMotion } from './body-motion.svelte';

export type AnimateTreeBodyParams = {
	duration?: number;
	delay?: number;
	ease?: Easing | Easing[];
};

/** The body's `animate` driver: mount runs `initial`, every later run is the real transition. */
export function attachTreeBodyMotion(params: AnimateTreeBodyParams = {}) {
	return treeBodyMotion(params);
}
