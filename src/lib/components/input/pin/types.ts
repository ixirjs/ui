import type { ControlPropsBase, InputLabels, InputStateChangeCallback } from '../types';

export interface InputPinControlProps extends ControlPropsBase {
	// entered characters, bindable
	/** Bindable pin string. */
	value?: string;
	// default 6
	/**
	 * Number of OTP slots.
	 * @default 6
	 */
	length?: number;
	// default 'numeric'
	/** Accepted character set. */
	type?: 'numeric' | 'alpha' | 'alphanumeric';
	/**
	 * Accessible name for the field. The cells are decoration, so this names the whole control.
	 * Unset, the field falls back to `labels.oneTimePassword` — but only when nothing else names it
	 * (an `aria-labelledby` from `Field.Control`, or a consumer `aria-label`).
	 * @default undefined
	 */
	ariaLabel?: string;
	/** Overrides for the control's accessible text; missing keys keep their English default. */
	labels?: Partial<InputLabels> | undefined;
	// separator every N slots (e.g. 3 for "123—456")
	/** Visual grouping (gap every N slots). */
	groupSize?: number;
	/** Semantic value callback; native `oninput` and `onchange` are event-only. */
	onvaluechange?: InputStateChangeCallback<string>;
	// fires when all slots are filled
	/** Fires once when all slots are filled. */
	oncomplete?: (value: string) => void;
}

/** @deprecated Renamed to `InputPinControlProps`. */
export type InputOtpControlProps = InputPinControlProps;
