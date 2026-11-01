export { default as Root } from './combobox-root.svelte';
export { default as Trigger } from './combobox-trigger.svelte';
export { default as Item } from './combobox-item.svelte';
export { default as Control } from './combobox-control.svelte';
export {
	Tail,
	Indicator,
	Content,
	Group,
	Divider,
	Title,
	Selection,
	// `Select.Selections` already reads the Bond's `allSelections`, free-text entries included.
	Selections,
	Placeholder,
	// The filter box — `Select.Query` resolves the combobox bond via the shared popover
	// context, so it drives the inherited `query` field (separate from the value `Control`).
	Query
} from '$ixirjs/ui/components/select/atoms';
