<script lang="ts">
	// Variant-lane ablation: the four defaultPreset families whose preset entries are
	// `variantEntry(...)` — the only preset surface the variants-commit memo (`variants.ts`) can
	// serve. Every other shipped entry is class-only and was cached before that memo existed, which
	// is why none of the eight `bench:ssr` layers can exercise it.
	// `defaultPreset` must be INSTALLED, as any real app does (`+layout.svelte`) — without it these
	// families fall back to a variant-less entry and the variants lane never runs at all.
	import { Button } from '$ixirjs/ui/components/button';
	import { Badge } from '$ixirjs/ui/components/badge';
	import { AlertRoot, AlertTitle, AlertDescription } from '$ixirjs/ui/components/alert';
	import { ToastRoot, ToastTitle } from '$ixirjs/ui/components/toast';
	import { defaultPreset, setPreset } from '$ixirjs/ui/preset';

	setPreset(defaultPreset);

	export type VariantLayer = 'button' | 'button-explicit' | 'badge' | 'alert' | 'toast';

	let { layer = 'button', n = 100 }: { layer?: VariantLayer; n?: number } = $props();
</script>

{#if layer === 'button'}
	{#each { length: n } as _, i (i)}
		<Button>Action {i}</Button>
	{/each}
{:else if layer === 'button-explicit'}
	{#each { length: n } as _, i (i)}
		<Button variant="outline" size="lg">Action {i}</Button>
	{/each}
{:else if layer === 'badge'}
	{#each { length: n } as _, i (i)}
		<Badge>Tag {i}</Badge>
	{/each}
{:else if layer === 'alert'}
	{#each { length: n } as _, i (i)}
		<AlertRoot>
			<AlertTitle>Heads up</AlertTitle>
			<AlertDescription>Something happened</AlertDescription>
		</AlertRoot>
	{/each}
{:else}
	{#each { length: n } as _, i (i)}
		<ToastRoot>
			<ToastTitle>Saved {i}</ToastTitle>
		</ToastRoot>
	{/each}
{/if}
