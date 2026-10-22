<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { setPreset, type PresetLike } from '$ixirjs/ui/preset';
	import { defaultPreset } from '$ixirjs/ui/preset/default';
	let {
		tone = 'hot',
		variants = undefined,
		layer = undefined,
		alternate = false,
		defaults = undefined
	}: {
		tone?: string;
		variants?: Record<string, unknown> | undefined;
		layer?: PresetLike | undefined;
		alternate?: boolean;
		defaults?: Record<string, unknown> | undefined;
	} = $props();
	setPreset({
		...defaultPreset,
		'card.body': () => ({
			variants: { tone: { hot: { class: 'hot-variant' }, cold: { class: 'cold-variant' } } }
		})
	});
	const consumer = () => ({ variants, defaults, ...(alternate ? { preset: 'card.body' } : {}) });
	const spec = {
		preset: 'card.header' as const,
		class: 'base',
		variantProps: () => ({ tone }),
		layer: () => layer
	};
	const first = Kernel.element(consumer, spec);
	const second = Kernel.element(consumer, spec);
	export const sharesAttrs = () => first.attrs === second.attrs;
</script>

<div {...first.attrs}></div>
