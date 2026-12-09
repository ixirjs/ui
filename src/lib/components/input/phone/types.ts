import type { Snippet } from 'svelte';
import type { ControlPropsBase, InputStateChangeCallback } from '../types';

// One overlay span rendered by the phone control's `span` snippet.
export type PhoneSpanType = 'country' | 'area' | 'prefix' | 'line' | 'other' | 'lit' | 'empty';
export interface PhoneSpan {
	text: string;
	class: string;
	style?: string;
	type: PhoneSpanType;
}

export interface InputPhoneControlProps extends ControlPropsBase {
	// Clean digits only (no format chars); full string in free mode
	/** Bindable phone string. */
	value?: string;
	// Input mask: `#` = required digit, `[#]` = optional digit, other chars are literals
	/** Mask pattern. # = required digit, [#] = optional. */
	format?: string;
	// Segment color map keyed by name with digit counts; must sum to total `#` in format
	/** Color map for segment highlighting. */
	segments?: Record<string, number>;
	/** Semantic value callback; native `oninput` and `onchange` are event-only. */
	onvaluechange?: InputStateChangeCallback<string>;
	/** Renders each overlay span of the formatted number — its text, class and segment type. */
	span?: Snippet<[PhoneSpan]>;
}
