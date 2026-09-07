<script lang="ts">
	import { FrontMatter } from '$docs/md/components';
	import { codeBlock, inlineCode, list } from '$docs/md/template';
	import type { Frontmatter } from '$docs/md/frontmatter';

	const frontmatter: Frontmatter = {
		id: 'motion',
		title: 'Motion System',
		category: 'animation',
		depth: 'intermediate',
		prerequisites: [],
		related: ['transitions', 'styling', 'crafting']
	};
</script>

<FrontMatter {frontmatter} />

# Motion and Animation Motion APIs are available on {inlineCode('HtmlElement')}. Supported hooks:

{list([
	'initial(node): one-time setup before transitions run',
	'enter(node): intro transition config',
	'exit(node): outro transition config',
	'animate(node): reactive animation hook after intro',
	'onmount(node) / ondestroy(node): lifecycle hooks'
])}

## Native Svelte transitions

{codeBlock(
	`<script lang="ts">
  import { HtmlElement } from '@ixirjs/ui/components/element';
  import { fade, slide } from 'svelte/transition';

  let open = $state(true);
</script>

{@render (open ? content : undefined)?.()}

{#snippet content()}
  <HtmlElement
    enter={(node) => fade(node, { duration: 200 })}
    exit={(node) => slide(node, { duration: 160 })}
  >
    Animated block
  </HtmlElement>
{/snippet}`,
	'svelte'
)}

## Reactive animation with external libraries This example requires installing GSAP separately. The
animate callback receives only the node; reactive state is read in its closure. Return cleanup to
cancel the superseded run. Native CSS or Element.animate often avoids another dependency.

{codeBlock(
	`<script lang="ts">
  import { HtmlElement } from '@ixirjs/ui/components/element';
  import gsap from 'gsap';

  let open = $state(false);
</script>

<HtmlElement
  initial={(node) => gsap.set(node, { opacity: 0, y: 12 })}
  animate={(node) => {
    const tween = gsap.to(node, {
      opacity: open ? 1 : 0,
      y: open ? 0 : 12,
      duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.2
    });
    return () => tween.kill();
  }}
>
  Content
</HtmlElement>`,
	'svelte'
)}

## Notes - {inlineCode('global')} defaults to {inlineCode('true')} for transitions. - Use {inlineCode(
	'initial'
)} for setup only; use {inlineCode('animate')} for state-driven updates. - Return a valid Svelte transition
config from {inlineCode('enter')} and {inlineCode('exit')}. For component authoring, animate-only
drivers can use a stable attachment key in Kernel attrs instead of the richer HtmlElement path. See
[Transitions](/docs/transitions/llms.txt).
