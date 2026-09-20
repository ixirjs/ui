<script module lang="ts">
	// The preset arm declares its transition in a preset record, not in consumer props — the one way
	// a transition could reach the render decision without the part's own spec mentioning motion.
	import { installPreset } from '$ixirjs/ui/preset';

	const fade = () => ({ duration: 20, css: (t: number) => `opacity: ${t}` });
	installPreset({
		'test.transition': () => ({ motion: { enter: fade } })
	} as never);
</script>

<script lang="ts">
	// Every ordinary fixture behind `anchor-budget.spec.ts` is motionless. This one records the
	// hydration cost of Kernel's transition leaf and the retained public HtmlElement renderer.
	import { HtmlElement } from '$ixirjs/ui/components/element';
	import KernelElement from '$ixirjs/ui/test/components/atom/kernel-element.test.svelte';
	import type { PresetModuleName } from '$ixirjs/ui/preset';

	export type TransitionArm = 'kernel' | 'element' | 'preset';

	let { n = 100, arm = 'kernel' }: { n?: number; arm?: TransitionArm } = $props();

	const MOTION = { enter: fade } as never;
	const PRESET = 'test.transition' as PresetModuleName;
</script>

{#each { length: n } as _, i (i)}
	{@render (arm === 'kernel' ? kernelItem : arm === 'preset' ? presetItem : elementItem)(i)}
{/each}

{#snippet kernelItem(i: number)}
	<KernelElement class={['px-4 py-2']} motion={MOTION}>Item {i}</KernelElement>
{/snippet}

{#snippet presetItem(i: number)}
	<KernelElement class={['px-4 py-2']} preset={PRESET}>Item {i}</KernelElement>
{/snippet}

{#snippet elementItem(i: number)}
	<HtmlElement class="px-4 py-2" exit={fade}>Item {i}</HtmlElement>
{/snippet}
