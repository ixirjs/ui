<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { DividerProps } from './types';

	let {
		as = 'div',
		base = undefined,
		vertical = false,
		transparent = false,
		...restProps
	}: DividerProps = $props();

	// The orientation classes are the part's own `attrs.class` — merged after the base class and
	// before the preset, exactly where the old in-consumer `$preset` sentinel placed them — so the
	// consumer's props pass through untouched and the class takes the cached static lane.
	const el = Kernel.element(() => restProps, {
		preset: 'divider',
		class: 'atoms-ui divider border-border',
		as: () => as,
		base: () => base,
		attrs: () => ({
			class: `${transparent ? 'bg-transparent ' : ''}${vertical ? 'mx-6 h-full border-r my-0' : 'my-6 w-full border-b mx-0'}`
		})
	});
	const leaf = Kernel.render(el);
</script>

{@render leaf(el)}
