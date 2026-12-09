import type { BondLike as Bond } from '$ixirjs/ui/kernel/types';
import type { PresetEntryRecord, PresetLike } from '$ixirjs/ui/preset';
import type { Variants } from '$ixirjs/ui/kernel/types';
import { resolvePreset as toRecord } from './preset';
import { unwrapVariantDef, variantSelectorKeys } from './variants';

export function resolvePresetLayer(
	layer: PresetLike | undefined,
	bond: Bond | undefined
): PresetEntryRecord | undefined {
	if (!layer) return undefined;
	// An instance layer has no preset key, so nothing to cache against.
	if (typeof layer === 'function') {
		return toRecord(layer({ bond })) as PresetEntryRecord | undefined;
	}
	return toRecord(layer);
}

/**
 * Prop names both variant sources consume as selectors, so the fold can keep them off the element.
 *
 * A local definition given as a bare function computes its own props and cannot be introspected, so
 * nothing is claimed for it — that path keeps today's behaviour rather than guessing at a key set.
 */
export function resolveConsumedVariantKeys(
	preset: PresetEntryRecord | undefined,
	localVariants: Variants | undefined,
	bond: Bond | undefined
): ReadonlySet<string> | undefined {
	const fromPreset = variantSelectorKeys(
		preset?.variants as Record<string, unknown> | undefined,
		preset?.compounds as ReadonlyArray<Record<string, unknown>> | undefined
	);
	// No shipped component passes a local definition, so keep that path off the common one entirely.
	if (localVariants === undefined) return fromPreset;

	const local = localVariantDefinition(localVariants, bond);
	const fromLocal = variantSelectorKeys(local?.variants, local?.compounds);
	if (!fromLocal?.size) return fromPreset;
	if (!fromPreset?.size) return fromLocal;
	return new Set([...fromPreset, ...fromLocal]);
}

// A plain (untagged) function stays opaque by design.
function localVariantDefinition(
	variants: Variants | undefined,
	bond: Bond | undefined
):
	| { variants?: Record<string, unknown>; compounds?: ReadonlyArray<Record<string, unknown>> }
	| undefined {
	if (!variants) return undefined;
	if (typeof variants === 'function') {
		const resolved = unwrapVariantDef(variants, bond ?? null);
		return resolved !== variants && resolved && typeof resolved === 'object'
			? (resolved as { variants?: Record<string, unknown> })
			: undefined;
	}
	// An object definition is a `VariantDefinition`, never a bare selector map — `resolveVariants`
	// reads `variants`/`compounds` off it and ignores anything else. Claiming a key it does not read
	// would strip an attribute nothing consumed.
	return variants as { variants?: Record<string, unknown> };
}
