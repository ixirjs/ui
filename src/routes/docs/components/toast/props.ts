import { renderPropsRow, type PropDefinition } from '$docs/types';

export const toastRootProps: PropDefinition[] = [
	{
		name: 'disabled',
		type: 'boolean',
		default: 'false',
		description: 'Disables interaction and prevents the toast from opening.'
	},
	{
		name: 'dismissible',
		type: 'boolean',
		default: 'undefined',
		description: 'Hint for presets to show or hide a close affordance.'
	},
	{
		name: 'duration',
		type: 'number',
		default: '0',
		description: 'Auto-dismiss delay in milliseconds. Set to 0 to disable auto-dismiss.'
	},
	{
		name: 'factory',
		type: '(props: ToastBondProps) => ToastBond',
		default: 'undefined',
		description: 'Optional factory to supply a custom bond instance.'
	},
	{
		name: 'labels',
		type: 'Partial<ToastLabels> | undefined',
		default: 'undefined',
		description: 'Accessible-name overrides; a consumer `aria-label` on the part still wins.'
	},
	{
		name: 'onclose',
		type: '((event: Event) => void) | undefined',
		default: 'undefined',
		description: 'Native close event handler for the rendered element.'
	},
	{
		name: 'onopenchange',
		type: 'StateChangeCallback<boolean, ToastBond> | undefined',
		default: 'undefined',
		description:
			'Called after a real open-state transition commits; close reasons are included when available.'
	},
	{
		name: 'onpausechange',
		type: '((paused: boolean) => void) | undefined',
		default: 'undefined',
		description:
			'Called when hover or focus pauses (`true`) or releases (`false`) the auto-dismiss timer. Bridges the pause to a timer the toast does not own, e.g. `toaster.pause(item.id)`.'
	},
	{
		name: 'open',
		type: 'boolean',
		default: 'true',
		description: 'Controls visibility. Bindable.'
	},
	{
		name: 'politeness',
		type: 'ToastPoliteness | undefined',
		default: "'polite'",
		description: 'Whether the item is a live region of its own. See ToastPoliteness.'
	},
	{
		name: 'presets',
		type: 'ToastPresets | undefined',
		default: 'undefined',
		description: 'Per-instance presentation overrides, one layer per part.'
	},
	renderPropsRow
];

export const toastTitleProps: PropDefinition[] = [
	{
		name: 'onclick',
		type: '((ev: MouseEvent) => void) | undefined',
		default: 'undefined',
		description:
			'Additional click handler. Call ev.preventDefault() to suppress the built-in close behavior.'
	},
	renderPropsRow
];

export const toastDescriptionProps: PropDefinition[] = [renderPropsRow];

export const toastCloseProps: PropDefinition[] = [
	{
		name: 'onclick',
		type: '((event: MouseEvent) => void) | undefined',
		default: 'undefined',
		description: 'Native click event.'
	},
	{
		name: 'onkeydown',
		type: '((event: KeyboardEvent) => void) | undefined',
		default: 'undefined',
		description: 'Native keydown event.'
	},
	renderPropsRow
];
