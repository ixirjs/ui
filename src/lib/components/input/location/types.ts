import type { ControlPropsBase, InputStateChangeCallback } from '../types';

export interface InputLocationControlProps extends ControlPropsBase {
	// raw coords e.g. "40.7128, -74.0060", bindable, normalised on input/paste
	/** Bindable formatted coordinate string. */
	value?: string;
	// decimal degrees, bindable, derived from value
	/** Bindable latitude. */
	lat?: number | undefined;
	// decimal degrees, bindable, derived from value
	/** Bindable longitude. */
	lng?: number | undefined;
	// 'dd' decimal degrees (default), 'dms' degrees/minutes/seconds
	/** Decimal degrees or degrees/minutes/seconds. */
	format?: 'dd' | 'dms';
	// decimal places in 'dd' mode (default 6)
	/**
	 * Decimal places for DD format.
	 * @default 6
	 */
	precision?: number;
	/** Semantic value callback with parsed `lat` and `lng` in context. */
	onvaluechange?: InputStateChangeCallback<
		string,
		{ lat: number | undefined; lng: number | undefined }
	>;
}
