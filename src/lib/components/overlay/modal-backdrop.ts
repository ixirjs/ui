// The modal backdrop both Dialog's root and PopoverDialog's dialog render: transparent and
// click-through while closed, a faint scrim that takes pointer events once open.
export const MODAL_BACKDROP_CLASS =
	'pointer-events-none absolute inset-0 flex h-full w-full items-center justify-center bg-neutral-900/0 transition-colors duration-200';
export const MODAL_BACKDROP_OPEN_CLASS = 'pointer-events-auto bg-neutral-900/10';
