<script lang="ts">
	import { FrontMatter } from '$docs/md/components';
	import { codeBlock, inlineCode } from '$docs/md/template';
	import bondCode from '../../migration/examples/tiles.svelte.ts?raw';
	import rootCode from '../../migration/examples/tiles-root.svelte?raw';
	import partCode from '../../migration/examples/tiles-trigger.svelte?raw';
	import type { Frontmatter } from '$docs/md/frontmatter';

	const frontmatter: Frontmatter = {
		id: 'extending',
		title: 'Extending & Authoring',
		category: 'architecture',
		depth: 'detailed',
		prerequisites: ['bonds'],
		related: ['composition', 'crafting', 'migration', 'vite-plugin']
	};
</script>

<FrontMatter {frontmatter} />

# Extending & Authoring Popup families share one `PopupBond` implementation. Their family names are
interfaces, not subclasses, and popup roots/items do not accept custom factories. Use live props,
presets and capabilities. Standalone owners use `PopupBond.create` and dispose their state;
component roots use `PopupBond.mount` for root-owned teardown.

{codeBlock(
	`import { PopupBond, isSelectBond } from '@ixirjs/ui/experimental';
import type { SelectBond } from '@ixirjs/ui/components/select';

// In a component root: live props, canonical state, root-owned disposal.
const bond: SelectBond = PopupBond.mount('select', liveProps);
bond.select(['alpha']);

// Family names are interfaces, not subclass constructors.
if (isSelectBond(contextValue)) contextValue.select(['beta']);`,
	'typescript'
)}

## Reuse parts you did not write A part resolves the context key its own family publishes. Share one
instance under several keys and both families' parts bind to it — which is all `PopoverDialog` is.

{codeBlock(
	`const bond = PopoverDialogContext.share(PopupBond.mount('popover-dialog', bondProps));
// Internal bridge: the borrowed parts read only the shared overlay contract.
DialogContext.share(bond as unknown as DialogBond);
PopoverContext.share(bond as unknown as PopoverBond);
OverlayContext.share(bond);`,
	'typescript'
)}

## Author a family These are the same runnable sources shown in the migration guide. The root owns
the binding and callback; the native button supplies keyboard activation.

{codeBlock(bondCode, 'typescript')}

{codeBlock(rootCode, 'svelte')}

{codeBlock(partCode, 'svelte')}

## Make a family fusable The {inlineCode('ixir({ fuse: true })')} Vite plugin (see the vite-plugin guide)
fuses a family only when it ships two files next to its parts. Each part's
{inlineCode('Kernel.element')} config moves into a recipe function in {inlineCode('recipes.ts')},
and the {inlineCode('.svelte')} part becomes a thin caller of it. A {inlineCode('fuse.json')} names each
part file, its recipe and the tag it renders. A root recipe is
{inlineCode('(id, input, rest) => { bond, el }')}, with its {inlineCode('input')} keys read live through
thunks. A leaf recipe is {inlineCode('(rest, bond) => el')}.

{codeBlock(
	`{
  "family": "card",
  "recipes": "./recipes",
  "parts": {
    "card-root.svelte": { "recipe": "cardRoot", "tag": "div", "root": true,
                          "input": ["disabled", "clickable", "onclick", "onkeydown"] },
    "card-title.svelte": { "recipe": "cardTitle", "tag": "h3" }
  }
}`,
	'json'
)}

The shipped part and the fused component call the same recipe, so they cannot drift. Button and Card
are the worked examples. ## Reuse the behaviour models

{codeBlock(
	`import { createRovingFocus, createSelection } from '@ixirjs/ui/shared';

// "What's committed" — the model owns the set algebra; storage stays yours.
// In a .svelte.ts module or component script; this example owns its storage.
let values = $state<string[]>([]);
const selection = createSelection<string>({
  get: () => values,
  set: (next) => { values = next; },
  mode: () => 'multiple',
  indexed: true
});

// "Which item is highlighted" — the id list and id-to-item resolution are injected.
#roving = createRovingFocus({
  ids: () => [...this.items.keys()],
  item: (id) => this.items.get(id)
});`,
	'typescript'
)}

A model is a field on the Bond. It owns the logic and nothing about the DOM; the attributes its
state implies are written in the part that renders the element. ## Type your own props Preset-driven
props (`variant`, `size`, …) are declared by the consumer, not the library: a preset is swappable,
so only the application knows which values it defines. Two routes — augment the props interface
directly, or, when a family declares its props as a type alias (which TypeScript cannot merge),
augment its `*ExtendProps` interface. Until you declare them, a misspelt value renders with no
variant classes and raises no error.

{codeBlock(
	`declare module '@ixirjs/ui/components/button' {
  interface ButtonProps {
    variant?: 'primary' | 'destructive' | 'app-brand';
  }
}

// Type-alias families expose a seam instead.
declare module '@ixirjs/ui/components/tree' {
  interface TreeRootExtendProps {
    variant?: 'compact' | 'comfortable';
  }
}`,
	'typescript'
)}

## Removed authoring APIs `defineBond`, `useRoot`, `definePart`, `defineLeaf`, `createAtomInstance`,
`bindBond`, `controlledProp`, `defineAtom`, the `Bond` and `Atom` classes, `Collection`, the
capability definition helpers and the role/slot keys were removed on 2026-08-27. See the migration
guide for the replacement of each.
