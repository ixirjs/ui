<script lang="ts">
	import { codeBlock } from '$docs/md/template';
	import { FrontMatter } from '$docs/md/components';

	let { data } = $props();
	const { frontmatter } = $derived(data);

	const END = '<' + '/script>';
	const transitionCode = `<script lang="ts">
  import { HtmlElement } from '@ixirjs/ui/components/element';
  import { fade } from 'svelte/transition';

  let open = $state(true);
${END}

<button onclick={() => { open = !open; }}>Toggle</button>
{@render (open ? content : undefined)?.()}

{#snippet content()}
  <HtmlElement motion={{
    enter: (node) => fade(node, { duration: 200 }),
    exit: (node) => fade(node, { duration: 150 })
  }}>
    Animated content
  </HtmlElement>
{/snippet}`;

	const animationCode = `<script lang="ts">
  import { HtmlElement } from '@ixirjs/ui/components/element';

  let expanded = $state(false);
${END}

<button onclick={() => { expanded = !expanded; }}>Toggle</button>
<HtmlElement motion={{
  animate: (node) => {
    // State is read from this closure, not supplied as a second argument.
    const opacity = expanded ? 1 : 0.5;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animation = node.animate({ opacity }, {
      duration: reduced ? 0 : 200,
      fill: 'forwards'
    });
    return () => animation.cancel();
  }
}}>
  Content
</HtmlElement>`;
</script>

<FrontMatter {frontmatter} />

# Transitions & Animations Motion is supported by HtmlElement and component parts whose documented
rendering contract includes it. Literal parts do not gain motion or polymorphism merely by receiving
those props. ## Enter and exit Use Svelte transition functions; no additional animation library is
required. The motion record groups initial, enter, exit and animate. Legacy flat phase props remain
supported. A null phase disables that phase; motion=null disables inherited motion.

{codeBlock(transitionCode, 'svelte')}

Transition callbacks return Svelte transition configs. They run when their rendering branch enters
or leaves, not merely when a CSS class changes. ## State-driven animation The animate callback
receives only the element. Read reactive state in its closure and return a cleanup function or a
controller with stop(). Cleanup cancels superseded animations and runs on teardown. If an enter
transition is present, animate waits for it to finish.

{codeBlock(animationCode, 'svelte')}

## Authoring parts For an animate-only first-party part, prefer a stable attachment key in
Kernel.element attrs with cancellation on cleanup. This keeps the literal-element lane instead of
escalating to HtmlElement. Use Kernel.render for enter/exit transitions, a base renderer,
polymorphic as, or preset retagging. Bind the leaf once in the script. Respect reduced-motion
preferences in your custom drivers and transitions; the library cannot enforce them inside arbitrary
callbacks.
