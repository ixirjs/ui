<script lang="ts">
	// Rendered twice by `scripts/vite-plugin-ixir.spec.mjs` — once as written, once through the
	// `ixir({ fuse: true })` plugin — and the two outputs compared. It exercises every path fusion
	// has: call-site expressions in attributes and text, a mixed attribute, entities, a void
	// element, a plain element holding a part, a block and a foreign component (both become
	// snippets), a root handler (`input`), and one root fusion must refuse (`bind:this`).
	import { Card } from '$ixirjs/ui/components/card';
	import { Button } from '$ixirjs/ui/components/button';

	let { n = 3, tint = 'tint', title = 'Hello' } = $props();
	let ref = $state();
	export const getRef = () => ref;
</script>

{#each { length: n } as _, i (i)}
	<Card.Root class={tint} data-i={i} aria-label="card {i}">
		<Card.Header>
			<Card.Title>{title} {i}</Card.Title>
			<Card.Description>Desc &amp; more</Card.Description>
		</Card.Header>
		<Card.Body>
			<section class="note"><Card.Subtitle>Sub {i}</Card.Subtitle></section>
			{#if i % 2}<span>odd</span>{/if}
			<Button>Go {i}</Button>
		</Card.Body>
		<Card.Footer>footer<br />end</Card.Footer>
	</Card.Root>
{/each}

<Card.Root onclick={() => {}}><Card.Title>Clickable</Card.Title></Card.Root>

<Card.Root bind:this={ref}><Card.Title>Bound</Card.Title></Card.Root>
