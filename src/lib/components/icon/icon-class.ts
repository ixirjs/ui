import './icon.css';

/**
 * What an `Icon` renders as, in one place — so a part that repeats per row (`Input.Icon`,
 * `Chip.Close`) renders the element itself instead of mounting `<Icon>`. An authoring internal,
 * deliberately NOT exported from `./index.ts`; the pattern is `list/item-class.ts`. Importing it
 * brings the `.ixir-icon` sizing rule along.
 */
export const ICON_CLASS =
	'ixir-icon inline-flex aspect-square h-6 items-center justify-center leading-none text-current';
