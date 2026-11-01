import type { PresetKey } from '$ixirjs/ui/preset/types';

export function mergePresetProps(
	preset: unknown,
	defaultPreset: PresetKey,
	restProps: Record<string, unknown>
): Record<string, unknown> & { preset: PresetKey } {
	return {
		preset: (preset ?? defaultPreset) as PresetKey,
		...stripDefaultLayerProps(restProps)
	};
}

// `defaults` is Kernel's internal low-priority presentation layer, never an ordinary DOM prop.
function stripDefaultLayerProps(
	restProps: Record<string, unknown>
): Record<string | symbol, unknown> {
	if (!Object.hasOwn(restProps, 'defaults')) {
		return restProps as Record<string | symbol, unknown>;
	}

	const out: Record<string | symbol, unknown> = {};
	for (const key in restProps) {
		if (!Object.hasOwn(restProps, key) || key === 'defaults') continue;
		out[key] = restProps[key];
	}
	const symbolProps = restProps as Record<string | symbol, unknown>;
	for (const key of Object.getOwnPropertySymbols(restProps)) out[key] = symbolProps[key];
	return out;
}
