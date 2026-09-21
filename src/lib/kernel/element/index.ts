// The element seam's DOM/motion leaves (ADR 0009) — kernel machinery, so it lives beneath the
// kernel. `@ixirjs/ui/components/element` is a facade over this barrel that keeps the published
// subpath and the alias families consumed the leaves through stable.
export { default as HtmlElement } from './html-element.svelte';
export { default as SvgElement } from './svg-element.svelte';

export * from './types';
export { scaleFade, type ScaleFadeParams } from './motion.svelte';
export { stopMotion } from './motion-host';
