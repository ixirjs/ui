import type { PlainPartProps } from '$ixirjs/ui/authoring';
import type { OmitKey } from '$ixirjs/ui/types';

export interface SwatchProps extends OmitKey<PlainPartProps<'span'>, 'children'> {
	/** Any valid CSS color string. Empty string or missing value shows the checkerboard only. */
	color?: string | undefined;
	/** Overrides for the swatch's accessible name; missing keys keep their English default. */
	labels?: Partial<SwatchLabels> | undefined;
}

/** Accessible text a Swatch renders. Pass any subset through `labels`; the rest stay English. */
export interface SwatchLabels {
	/** @default 'No color' — the name of an empty swatch. */
	empty: string;
	/** Names a filled swatch. @default (color) => `Color: ${color}` */
	color: (color: string) => string;
}
