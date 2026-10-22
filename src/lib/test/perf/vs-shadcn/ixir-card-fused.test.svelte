<script module lang="ts">
	import { defaultPreset, installPreset } from '$ixirjs/ui/preset';

	installPreset(defaultPreset);
</script>

<script lang="ts">
	// The fusion ceiling: `card` with each card's four parts compiled into one component. Same
	// output contract as `card`; the delta is what three component boundaries per card cost.
	import CardFused from './card-fused-unit.test.svelte';
	import type { FixtureProps } from './props.js';

	let { n = 100, tint = '', bump = '' }: FixtureProps = $props();
</script>

{#each { length: n } as _, i (i)}
	<CardFused {i} {tint} />
{/each}

<CardFused i="Probe" tint={bump} />
