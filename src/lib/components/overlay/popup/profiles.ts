/** Profiles are data. Shared capabilities implement every policy; no per-family setup functions. */
export interface PopupProfile {
	name: string;
	positioned: boolean;
	collection: boolean;
	selection: boolean;
	query: boolean;
	customSelections: boolean;
	dates: boolean;
	pointerAnchor: boolean;
	trigger: 'click' | 'hover' | 'context-menu';
	popupRole: 'dialog' | 'menu' | 'listbox';
	/**
	 * Mount the surface only while open (or exiting). Popover and Tooltip only: collection
	 * families keep their items mounted so labels and selection resolve while closed.
	 */
	lazy?: boolean;
}

const popup: PopupProfile = {
	name: 'popover',
	positioned: true,
	collection: false,
	selection: false,
	query: false,
	customSelections: false,
	dates: false,
	pointerAnchor: false,
	trigger: 'click',
	popupRole: 'dialog',
	lazy: false
};
const menu: PopupProfile = { ...popup, name: 'dropdown-menu', collection: true, popupRole: 'menu' };
const select: PopupProfile = {
	...menu,
	name: 'select',
	selection: true,
	query: true,
	popupRole: 'listbox'
};

const popover: PopupProfile = { ...popup, lazy: true };

export const profiles = {
	popover,
	'dropdown-menu': menu,
	select,
	combobox: { ...select, name: 'combobox', customSelections: true },
	tooltip: { ...popup, name: 'tooltip', trigger: 'hover', lazy: true },
	'context-menu': { ...menu, name: 'context-menu', pointerAnchor: true, trigger: 'context-menu' },
	'date-picker': { ...popup, name: 'date-picker', dates: true },
	'popover-dialog': { ...popup, name: 'popover-dialog', positioned: false }
} as const satisfies Record<string, PopupProfile>;

export type PopupFamily = keyof typeof profiles;

// A profile selects allocations at construction; mutating it afterward would invalidate that contract.
for (const profile of Object.values(profiles)) Object.freeze(profile);
Object.freeze(profiles);
