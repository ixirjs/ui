// The element seam's DOM/motion leaves (ADR 0009) — kernel machinery, so it lives beneath the
// kernel. Families import it as `$ixirjs/ui/kernel/element`; `@ixirjs/ui/components/element` publishes it.
export { default as HtmlElement } from './html-element.svelte';
export { default as SvgElement } from './svg-element.svelte';

export * from './types';
export { scaleFade, type ScaleFadeParams } from './motion.svelte';
export { stopMotion } from './motion-host';
