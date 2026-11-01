export { defaultPreset } from './default';
export { BUILT_IN_PRESET_KEYS, type BuiltInPresetName } from './manifest';
export type {
	BuiltInPresetModuleMap,
	FallbackPreset,
	MergedPresetLayers,
	Motion,
	MotionAnimateFunction,
	MotionCleanup,
	MotionInitialFunction,
	MotionTransitionFunction,
	Preset,
	PresetContext,
	PresetEntry,
	PresetEntryRecord,
	PresetEntryValue,
	PresetKey,
	PresetLike,
	PresetModuleMap,
	PresetModuleName,
	PresetRender,
	ResolvedMotion
} from './types';

export {
	definePreset,
	fallbackPreset,
	installPreset,
	mergePresetLayers,
	setPreset
} from './context.svelte';
