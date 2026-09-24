<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { toClassValue } from '$ixirjs/ui/utils';
	import type { ImageProps } from './types';

	let {
		src = undefined,
		alt = undefined,
		children = undefined,
		...restProps
	}: ImageProps = $props();

	let hasError = $state(false);

	// The error class is the part's own `attrs.class`: merged before the preset, where the old
	// in-consumer `$preset` sentinel put it. The consumer's props pass through untouched unless their
	// `class` is the function form, which is called with `{ error }` here as it always was.
	const el = Kernel.element(
		() =>
			typeof restProps.class === 'function'
				? { ...restProps, class: toClassValue(restProps.class, { error: hasError }) }
				: restProps,
		{
			preset: 'image',
			class: 'flex items-center justify-center overflow-hidden rounded-lg',
			attrs: () => ({ class: hasError ? 'bg-foreground/5' : '' })
		}
	);
</script>

<div {...el.attrs}>
	<img
		class={[hasError && 'hidden size-full object-cover']}
		{src}
		{alt}
		onerror={() => {
			hasError = true;
		}}
	/>

	{@render (hasError ? children : undefined)?.()}
</div>
