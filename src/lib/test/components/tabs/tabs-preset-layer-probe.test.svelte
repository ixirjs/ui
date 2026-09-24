<script lang="ts">
	// A family `presets` slot AND a consumer `presetLayer` on the same part: the Kernel folds the
	// family layer first, then the consumer's (`consumer-preset-layer.svelte.spec.ts`).
	import { TabsBody, TabsHeader, TabsRoot } from '$ixirjs/ui/components/tabs';
	import type { PresetLike } from '$ixirjs/ui/preset';

	let {
		headerLayer = undefined,
		bodyLayer = undefined
	}: { headerLayer?: PresetLike; bodyLayer?: PresetLike } = $props();
</script>

<TabsRoot
	value="one"
	presets={{
		header: {
			class: 'family-header p-1',
			attrs: { 'data-family': 'header', 'data-who': 'family' }
		},
		body: { class: 'family-body p-1', attrs: { 'data-family': 'body', 'data-who': 'family' } }
	}}
>
	<TabsHeader data-testid="header" presetLayer={headerLayer} />
	<TabsBody data-testid="body" presetLayer={bodyLayer} />
</TabsRoot>
