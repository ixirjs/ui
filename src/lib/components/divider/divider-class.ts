/**
 * What a `Divider` renders as, in one place — so `List.Divider` renders the element itself instead
 * of mounting `<Divider>` (one component boundary and a props spread less). An authoring internal,
 * deliberately NOT exported from `./index.ts`; the pattern is `list/item-class.ts`.
 */
export const DIVIDER_CLASS = 'atoms-ui divider border-border';

/** The orientation classes a divider part passes as its own `attrs.class`. */
export function dividerOrientationClass(vertical: boolean, transparent: boolean): string {
	return `${transparent ? 'bg-transparent ' : ''}${vertical ? 'mx-6 h-full border-r my-0' : 'my-6 w-full border-b mx-0'}`;
}
