import type { ControlPropsBase, InputStateChangeCallback } from '../types';

export interface InputCurrencyControlProps extends ControlPropsBase<'min' | 'max' | 'step'> {
	// raw decimal string, bindable, e.g. "1234.50"
	/** Bindable raw numeric string. */
	value?: string;
	// parsed amount, bindable
	/** Bindable parsed numeric amount. */
	amount?: number | undefined;
	// ISO 4217, default 'USD'
	/** ISO 4217 currency code. */
	currency?: string;
	// BCP 47, default 'en-US'
	/** BCP 47 locale for formatting. */
	locale?: string;
	// default 2
	/**
	 * Decimal places.
	 * @default 2
	 */
	precision?: number;
	/** Minimum value. */
	min?: number;
	/** Maximum value. */
	max?: number;
	// arrow up/down step, defaults to 10^(-precision)
	/** Granularity the value snaps to. */
	step?: number;
	/** Semantic value callback with parsed `amount`; native callbacks are event-only. */
	onvaluechange?: InputStateChangeCallback<string, { amount: number | undefined }>;
}
