/** Default portal-local bands; offsets may reorder surfaces within the same stacking context. */
export const LAYER_BASE = { base: 0, positioned: 10, modal: 20, ambient: 30 } as const;
export type LayerName = keyof typeof LAYER_BASE;
export type LayerInput = number | LayerName | (string & {});
export type LayerRelation = { below?: string; above?: string };
/** Numbers are offsets; functions receive the natural elevation and return a final z-index. */
export type ZIndexInput = number | ((layerValue: number) => number);

export function resolveZIndexOffset(input: ZIndexInput | undefined, naturalLayer: number): number {
	if (typeof input === 'function') return input(naturalLayer) - naturalLayer;
	return typeof input === 'number' && Number.isFinite(input) ? input : 0;
}
