import { renderPropsRow, type PropDefinition } from '$docs/types';

export const stepRootProps: PropDefinition[] = [
	{
		name: 'as',
		type: '(string & {}) | Exclude<E, undefined>',
		default: 'undefined',
		description: 'No effect: `Step.Root` renders no element. Style `Step.Header` instead.'
	},
	{
		name: 'base',
		type: 'Exclude<B, undefined>',
		default: 'undefined',
		description: 'No effect: `Step.Root` renders no element.'
	},
	{
		name: 'children',
		type: 'StepChildren',
		default: 'undefined',
		description: 'Content of the step: its header, body and the rest of its parts.'
	},
	{
		name: 'class',
		type: 'ClassValue | ClassValueFunction | ClassValue[]',
		default: 'undefined',
		description: 'No effect: `Step.Root` renders no element. Style `Step.Header` instead.'
	},
	{
		name: 'completed',
		type: 'boolean',
		default: 'false',
		description: 'Whether this step is completed'
	},
	{
		name: 'disabled',
		type: 'boolean',
		default: 'false',
		description: 'Whether this step is disabled'
	},
	{
		name: 'factory',
		type: 'Factory<StepBond>',
		default: 'undefined',
		description: 'Custom factory for creating step bond'
	},
	{
		name: 'index',
		type: 'number',
		default: 'required',
		description: 'Step index (0-based) in the stepper sequence'
	},
	{
		name: 'motion',
		type: 'Motion<ElementType<E>> | null',
		default: 'undefined',
		description: 'No effect: `Step.Root` renders no element.'
	},
	{
		name: 'oninit',
		type: 'LifecycleAttachment<object>',
		default: 'undefined',
		description: 'No effect: `Step.Root` renders no element.'
	},
	{
		name: 'optional',
		type: 'boolean',
		default: 'false',
		description: 'Whether this step is optional'
	},
	{
		name: 'preset',
		type: 'PresetKey',
		default: 'undefined',
		description: 'No effect: `Step.Root` renders no element.'
	},
	{
		name: 'presetLayer',
		type: 'PresetLike',
		default: 'undefined',
		description: 'No effect: `Step.Root` renders no element.'
	},
	{
		name: 'variants',
		type: 'Variants',
		default: 'undefined',
		description: 'No effect: `Step.Root` renders no element.'
	},
	renderPropsRow
];

export const stepIndicatorProps: PropDefinition[] = [renderPropsRow];

export const stepHeaderProps: PropDefinition[] = [renderPropsRow];

export const stepTitleProps: PropDefinition[] = [renderPropsRow];

export const stepDescriptionProps: PropDefinition[] = [renderPropsRow];

export const stepBodyProps: PropDefinition[] = [renderPropsRow];

export const stepSeparatorProps: PropDefinition[] = [renderPropsRow];

export const stepContentProps: PropDefinition[] = [renderPropsRow];

export const stepperRootProps: PropDefinition[] = [
	{
		name: 'disabled',
		type: 'boolean',
		default: 'false',
		description: 'Disable the entire stepper'
	},
	{
		name: 'factory',
		type: 'Factory<StepperBond>',
		default: 'undefined',
		description: 'Custom factory for creating stepper bond'
	},
	{
		name: 'linear',
		type: 'boolean',
		default: 'false',
		description: 'Enforce linear progression - users can only navigate to adjacent steps'
	},
	{
		name: 'onstepchange',
		type: 'StateChangeCallback<number, StepperBond> | undefined',
		default: 'undefined',
		description: 'Semantic callback; runs after the active step commits.'
	},
	{
		name: 'orientation',
		type: '"horizontal" | "vertical"',
		default: 'undefined',
		description: 'Layout orientation for the stepper'
	},
	{
		name: 'presets',
		type: 'StepperPresets | undefined',
		default: 'undefined',
		description: 'Per-instance presentation overrides, one layer per part.'
	},
	{
		name: 'step',
		type: 'number',
		default: '0',
		description: 'Active step index (0-based). Bindable for two-way sync.'
	},
	renderPropsRow
];

export const stepperHeaderProps: PropDefinition[] = [renderPropsRow];

export const stepperBodyProps: PropDefinition[] = [renderPropsRow];

export const stepperFooterProps: PropDefinition[] = [renderPropsRow];

export const stepperContentProps: PropDefinition[] = [renderPropsRow];
