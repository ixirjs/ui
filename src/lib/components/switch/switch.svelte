<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { SwitchProps, SwitchThumbSnippetProps } from './types';

	let {
		checked = $bindable(false),
		disabled = false,
		id,
		name,
		value,
		onclick = undefined,
		oncheckedchange = undefined,
		children = undefined,
		thumbContent = undefined,
		presets = undefined,
		...restProps
	}: SwitchProps = $props();

	function handleClick(event: MouseEvent) {
		onclick?.(event);

		if (disabled || event.defaultPrevented) return;

		checked = !checked;
		oncheckedchange?.(checked, { event });
	}

	// The state styling is keyed on the attributes the part already renders (`data-checked`,
	// `aria-disabled`) and lives in the static base class, so the consumer's props pass straight
	// through and the class resolves on the static lane. An attribute variant also outranks the
	// preset's plain `bg-input` by specificity — a plain own-attrs `bg-foreground` would not: the
	// Kernel merges a part's own `attrs.class` BEFORE the preset, which then wins the conflict.
	const el = Kernel.element(() => restProps, {
		preset: 'switch',
		class:
			'switch-root bg-input outline-primary relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 outline-0 outline-offset-2 data-[checked=true]:bg-foreground aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
		attrs: () => ({
			type: 'button',
			role: 'switch',
			'aria-checked': checked,
			'aria-disabled': disabled || undefined,
			'data-checked': checked,
			onclick: handleClick
		})
	});
	// The thumb's resolved props are handed to the thumb snippet, so they resolve through the seam
	// without an element of their own.
	const thumb = Kernel.element(() => ({}), {
		preset: 'switch.thumb',
		class:
			'switch-thumb bg-background pointer-events-none block h-4 w-4 translate-x-1 rounded-full shadow-sm transition-transform duration-200 data-[checked=true]:translate-x-6 rtl:-translate-x-1 rtl:data-[checked=true]:-translate-x-6',
		layer: () => presets?.thumb,
		variantProps: () => ({ checked }),
		attrs: () => ({ 'data-checked': checked })
	});
</script>

<button {...el.attrs}>
	<input
		{id}
		{name}
		{value}
		{disabled}
		type="checkbox"
		bind:checked
		hidden
		tabindex="-1"
		class="pointer-events-none"
		aria-hidden="true"
	/>

	<!-- Thumb -->
	{@render (thumbContent ?? defaultThumb)({ checked, props: thumb.attrs })}
</button>

{@render children?.()}

{#snippet defaultThumb({ props }: SwitchThumbSnippetProps)}
	<span {...props}></span>
{/snippet}
