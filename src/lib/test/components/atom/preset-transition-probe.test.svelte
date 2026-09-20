<script module lang="ts">
	// A preset whose record declares the transition — the one way `enter`/`exit` reach the render
	// decision without the part's own spec mentioning motion (kernel.svelte.ts reads the record's
	// `motion` at init as `presetMotion`). Guards the init-time decision behind motion-ownership.
	import { installPreset } from '$ixirjs/ui/preset';

	const fade = () => ({ duration: 20, css: (t: number) => `opacity: ${t}` });
	installPreset({
		'test.transition': () => ({ motion: { enter: fade } })
	} as never);
</script>

<script lang="ts">
	import KernelElement from '$ixirjs/ui/test/components/atom/kernel-element.test.svelte';
	import type { PresetModuleName } from '$ixirjs/ui/preset';

	// The atom's `preset` prop is the manifest union; a test-only key rides in through the cast.
	let { preset = 'test.transition' as PresetModuleName }: { preset?: PresetModuleName } = $props();
</script>

<KernelElement {preset} data-testid="preset-motion">Body</KernelElement>
