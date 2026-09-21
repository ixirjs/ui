// The element seam's DOM/motion leaves live in `kernel/element` — they are kernel machinery, not a
// component family. This barrel is the facade that keeps `@ixirjs/ui/components/element` (and the
// alias-based paths families use to reach the leaves) stable. The published surface
// (`src/lib/public/…`) stays hand-curated and unchanged.
export * from '$ixirjs/ui/kernel/element';
