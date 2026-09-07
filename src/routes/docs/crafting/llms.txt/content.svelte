<script lang="ts">
	import { FrontMatter } from '$docs/md/components';
	import { codeBlock, inlineCode, list } from '$docs/md/template';
	import type { Frontmatter } from '$docs/md/frontmatter';

	const frontmatter: Frontmatter = {
		id: 'crafting',
		title: 'Crafting Components from Scratch',
		category: 'architecture',
		depth: 'detailed',
		prerequisites: ['philosophy', 'imports'],
		related: ['composition', 'variants', 'motion', 'styling']
	};
</script>

<FrontMatter {frontmatter} />

# Crafting Components from Scratch ## Build in layers 1. Start with behavior and semantics. 2.
Expose a small public API. 3. Add variants and preset integration. 4. Add motion only when it
improves UX. ## Minimal component skeleton

{codeBlock(
	`<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { Kernel } from '@ixirjs/ui/shared';

  let { children, ...rest }: HTMLAttributes<HTMLSpanElement> & {
    children?: Snippet;
  } = $props();
  const el = Kernel.element(() => rest, {
    preset: 'badge',
    class: 'inline-flex items-center rounded-md px-2 py-1 text-xs font-medium'
  });
</script>

<span {...el.attrs}>{@render children?.()}</span>`,
	'svelte'
)}

This literal span intentionally has no polymorphic renderer or motion contract. Use Kernel.render
only when the part needs enter/exit transitions, a base renderer, polymorphic as, or preset
retagging. Keep rest props behind a thunk so the Kernel tracks live reads. ## Compound component
checklist For multi-part components (for example popovers, menus, drawers):

{list([
	'Provide a Root component that owns state and context.',
	'Expose focused child parts (Trigger, Content, Item, etc.).',
	'Share state via a bond/context object, not prop drilling.',
	'Document each part’s rendering contract; literal parts do not support base/as overrides.'
])}

## Import and naming guidelines - Export public APIs from {inlineCode('@ixirjs/ui')}. - Use
kebab-case filenames. - Use PascalCase component symbols and camelCase helpers. ## Common pitfalls

{list([
	'Overloading components with too many one-off props.',
	'Hardcoding styles instead of using variants + preset.',
	'Using internal source imports in app code.',
	'Skipping accessibility states and ARIA attributes.'
])}
