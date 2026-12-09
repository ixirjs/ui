<script lang="ts" module>
	// The swatch's insides, exported so a fused unit (`fuse.json` `fallback`) renders the same
	// snippet the shipped part does. Module-level, so it reads the swatch through its argument.
	import type { SwatchView } from './recipes.svelte';

	export { swatchBody };
</script>

<script lang="ts">
	import { swatchRoot } from './recipes.svelte';
	import type { SwatchProps } from './types';

	let { color = '', labels = undefined, ...restProps }: SwatchProps = $props();

	// No `$props.id()`: a swatch derives no part ids, and the call would add a hydration marker.
	const { el, leaf, args } = swatchRoot(
		'',
		{ color: () => color, labels: () => labels },
		() => restProps
	);
</script>

{@render leaf(el, swatchBody, args)}

{#snippet swatchBody(swatch: SwatchView)}
	<span aria-hidden="true" class="checkerboard absolute inset-[0.5px] rounded-inherit"></span>
	{@render (!swatch.isEmpty() ? fill : undefined)?.(swatch)}
{/snippet}

<!-- Keep this local declaration at template top level; a snippet inside component children becomes a prop. -->
{#snippet fill(swatch: SwatchView)}
	<span
		aria-hidden="true"
		class="fill absolute -inset-px"
		style="background-color: {swatch.color()};"
	></span>
{/snippet}

<style>
	:global(.swatch) {
		position: relative;
		display: inline-block;
		flex-shrink: 0;
		overflow: hidden;
		isolation: isolate;
		/* Background fills the anti-aliased edge gap at rounded corners */
		background-color: color-mix(in oklch, var(--foreground) 5%, transparent);
	}

	.checkerboard {
		background-image:
			repeating-conic-gradient(
				color-mix(in oklch, var(--foreground) 100%, transparent) 0% 25%,
				transparent 0% 50%
			),
			repeating-conic-gradient(
				color-mix(in oklch, var(--foreground) 100%, transparent) 0% 25%,
				transparent 0% 50%
			);
		background-size:
			8px 8px,
			8px 8px;
		background-position:
			0 0,
			4px 4px;
		mask-image: radial-gradient(ellipse 85% 85% at 50% 50%, black 40%, transparent 100%);
		-webkit-mask-image: radial-gradient(ellipse 85% 85% at 50% 50%, black 40%, transparent 100%);
	}
</style>
