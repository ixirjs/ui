import { mergePresetLayers, type PresetContext, type PresetLike } from '$ixirjs/ui/preset';

/**
 * One `presetLayer` for a part that hands its props to another component: the family's
 * `presets.<slot>` first, the consumer's own layer on top (consumer wins), instead of the
 * consumer's replacing the slot outright. Returns the lone layer untouched when only one is set.
 */
export function layerOver(
	family: PresetLike | undefined,
	own: PresetLike | undefined
): PresetLike | undefined {
	if (!family || !own) return own ?? family;
	return (ctx: PresetContext) =>
		mergePresetLayers(
			typeof family === 'function' ? family(ctx) : family,
			typeof own === 'function' ? own(ctx) : own
		);
}
