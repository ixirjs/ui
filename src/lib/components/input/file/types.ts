import type { Snippet } from 'svelte';
import type { ControlPropsBase, InputLabels, InputStateChangeCallback } from '../types';

export type InputFileControlProps = ControlPropsBase<'files' | 'accept' | 'multiple'> &
	InputFileControlOwnProps;

export interface InputFileControlOwnProps {
	// bindable
	/**
	 * Bindable selected file list.
	 * @default []
	 */
	files?: File[];
	// MIME types / extensions, e.g. "image/*,.pdf"
	/** Accepted MIME types or file extensions. */
	accept?: string;
	/**
	 * Allow multiple file selection.
	 * @default false
	 */
	multiple?: boolean;
	/**
	 * Custom trigger button content.
	 * @default built-in
	 */
	triggerContent?: Snippet<[{ files: File[]; hasFiles: boolean; open: () => void }]>;
	/** Overrides for the control's accessible text; missing keys keep their English default. */
	labels?: Partial<InputLabels> | undefined;
	/** Semantic file-list callback; native `oninput` and `onchange` are event-only. */
	onfileschange?: InputStateChangeCallback<File[]>;
}
