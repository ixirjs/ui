<script lang="ts">
	import { Icon } from '$ixirjs/ui/components/icon';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { pressKeydown } from '$ixirjs/ui/capability';
	import { AlertContext } from './bond.svelte';
	import { label } from './labels';
	import type { AlertCloseButtonProps } from './types';

	let {
		as = 'button',
		base = undefined,
		children = undefined,
		...restProps
	}: AlertCloseButtonProps = $props();
	const alert = AlertContext.getOptional();

	// A consumer handler runs first (the seam composes it) and cancels by preventing default. A
	// disabled alert keeps its close button inert.
	function dismiss(event: Event) {
		if (!alert || alert.isDisabled) return;
		alert.close({ event, reason: 'close-button' });
	}
	function onclick(event: MouseEvent) {
		if (!event.defaultPrevented) dismiss(event);
	}
	const onkeydown = pressKeydown(dismiss);

	const el = Kernel.element(() => restProps, {
		preset: 'alert.close',
		class:
			'alert-close-button border-border flex size-6 items-center justify-center rounded p-0.5 transition-colors hover:bg-black/10 dark:hover:bg-white/10',
		state: alert,
		layer: () => alert?.props.presets?.close,
		as: () => as,
		base: () => base,
		attrs: () => {
			const isButton = as === 'button';
			return {
				type: isButton ? 'button' : undefined,
				role: isButton ? undefined : 'button',
				tabindex: isButton ? undefined : 0,
				...(alert ? { id: alert.closeId } : {}),
				'aria-label': label(alert?.props.labels, 'close'),
				onclick,
				onkeydown
			};
		}
	});
	const leaf = Kernel.render(el);
</script>

{@render leaf(el, body)}

{#snippet body()}
	{@render (children ?? fallback)({ alert: alert! })}
{/snippet}

{#snippet fallback()}
	<Icon class="h-full">
		<svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
			<path
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="2"
				d="M6 18L18 6M6 6l12 12"
			/>
		</svg>
	</Icon>
{/snippet}
