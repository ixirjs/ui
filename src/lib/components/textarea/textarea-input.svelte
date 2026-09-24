<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import type { ClassValue } from '$ixirjs/ui/utils';
	import type { PresetKey } from '$ixirjs/ui/preset';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { getPreset } from '$ixirjs/ui/preset/context.svelte';
	import { TextareaContext } from './context';
	import type { TextareaInputProps } from './types';

	let {
		value = $bindable(),
		autoResize = false,
		onvaluechange = undefined,
		...restProps
	}: TextareaInputProps &
		HTMLAttributes<HTMLTextAreaElement> & {
			class?: ClassValue;
			preset?: PresetKey;
		} = $props();

	let textareaEl = $state<HTMLTextAreaElement>();

	function resize() {
		if (!autoResize || !textareaEl) return;
		textareaEl.style.height = 'auto';
		textareaEl.style.height = `${textareaEl.scrollHeight}px`;
	}

	$effect(() => {
		void value;
		resize();
	});

	// Optional context: a bare input, or one mounted as `Field.Control`'s `base`, has no root.
	const root = TextareaContext.get();
	// `textarea` stays the base, so a theme that styled the input through it
	// renders as before; `textarea.input` layers on top (the shipped preset leaves it empty, so the
	// look is unchanged). A per-instance `presets.input` takes that layer's place. Read once at init,
	// because `getPreset` may read context. An empty layer keeps the part on the static lane.
	const inputLayer = getPreset('textarea.input');

	// The seam runs a consumer `oninput` prop first and skips this one when it prevented the
	// default; the gate covers a consumer's own listener, which never reaches the seam.
	function handleInput(event: Event) {
		if (event.defaultPrevented) return;
		value = (event.currentTarget as HTMLTextAreaElement).value;
		onvaluechange?.(value, { event, reason: 'input' });
		resize();
	}

	const el = Kernel.element(() => restProps, {
		preset: 'textarea',
		class: 'border-border w-full p-2 outline-none',
		layer: () => root?.presets?.input ?? inputLayer,
		attrs: () => ({ oninput: handleInput })
	});
</script>

<!-- `value` flows in only: the handler above is the one writer, so a vetoed input (a consumer's
`preventDefault`) commits nothing to a `bind:value` either. -->
<textarea bind:this={textareaEl} {value} {...el.attrs}></textarea>
