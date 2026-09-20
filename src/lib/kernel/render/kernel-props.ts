/**
 * The kernel prop vocabulary, owned once.
 *
 * Three lists used to spell the same facts in three places: `KERNEL_PROP_NAMES` in the deleted
 * `kernel/element.svelte.ts` (which props are not element attributes), `hasRichProps` in the
 * deleted `kernel/index.svelte.ts` (which props force full presentation), and the motion tests
 * spread across `renderMode`/`declaresTransition` (the latter retired with the element vestige).
 * `PRESENTATION_PROP_NAMES`, `MOTION_PROP_NAMES` and `needsPresentation` were that inheritance's
 * last live members in this file; retired with them, since lane selection now lives in the Kernel.
 * They had to be edited together and nothing enforced it: a name added to one list and missed in
 * another silently changes which lane a part takes, which is invisible in the rendered output and
 * shows up only as a performance or resolution bug.
 *
 * This module is the single source. It is plain TypeScript with no Svelte or runtime imports so
 * every seam can reach it without a cycle.
 */

/**
 * Props Kernel interprets. Everything else in a config is an element attribute.
 *
 * `part` is here and is *also* a real HTML attribute — the attrs assembler re-adds it when it is a
 * string. `children` is here because a body is dispatched, never spread.
 */
export const KERNEL_PROP_NAMES: ReadonlySet<string> = new Set([
	'class',
	'as',
	'base',
	'variants',
	'variantProps',
	'defaults',
	'motion',
	'oninit',
	'preset',
	'presetLayer',
	'bond',
	'atom',
	'part',
	'children'
]);
