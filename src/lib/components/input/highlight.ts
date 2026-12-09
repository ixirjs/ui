/**
 * The segment highlight tokens a theme sets as `--input-hl-<token>` (documented on the Input docs
 * page). Every segmented control colours its spans through these, so one theme drives them all.
 */
export type InputHighlight =
	| 'primary'
	| 'secondary'
	| 'accent'
	| 'muted'
	| 'dim'
	| 'info'
	| 'positive'
	| 'warning'
	| 'error';

/** A highlight token as a CSS colour: the theme's `--input-hl-<token>`, else `fallback`. */
export function hlColor(token: InputHighlight, fallback = 'var(--foreground)'): string {
	return `var(--input-hl-${token}, ${fallback})`;
}

/** An inline `style` colouring a segment with `token`; `extra` appends declarations (`; font-weight: 500`). */
export function hl(token: InputHighlight, extra = '', fallback?: string): string {
	return `color: ${hlColor(token, fallback)}${extra}`;
}
