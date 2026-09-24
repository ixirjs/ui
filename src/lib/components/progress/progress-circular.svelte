<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { clamp } from '$ixirjs/ui/utils/math';
	import type { ProgressCircularProps } from './types';
	import { SvgElement } from '$ixirjs/ui/components/element';

	let { value = null, max = 100, ...restProps }: ProgressCircularProps = $props();

	const isIndeterminate = $derived(value === null || value === undefined);
	const percent = $derived(isIndeterminate ? null : clamp((value! / max) * 100, 0, 100));

	const radius = 20;
	const circumference = 2 * Math.PI * radius;
	const strokeDashoffset = $derived(
		isIndeterminate ? circumference : circumference - (percent! / 100) * circumference
	);

	const el = Kernel.element(() => restProps, {
		preset: 'progress.circular',
		class: 'progress-root progress-root--circular relative inline-flex items-center justify-center',
		attrs: () => ({
			role: 'progressbar',
			'aria-valuemin': 0,
			'aria-valuemax': max,
			// Clamped like the fill: an out-of-range value must not announce past the bounds.
			'aria-valuenow': isIndeterminate ? undefined : clamp(value!, 0, max),
			'aria-valuetext': isIndeterminate ? undefined : `${Math.round(percent!)}%`,
			'data-indeterminate': isIndeterminate,
			'data-value': isIndeterminate ? undefined : (value ?? undefined),
			'data-max': max,
			'data-completed': !isIndeterminate && percent === 100
		})
	});
	// Dispatches rather than writing a literal `<div>`: this component owns a style block with
	// keyframes, and Svelte stamps its scope hash onto any spread-bearing element in the template.
	// The leaf renders the element from Kernel's module, so the hash stays off it.
	const leaf = Kernel.render(el);
</script>

{@render leaf(el, circularBody)}

{#snippet circularBody()}
	<svg viewBox="0 0 48 48" class="h-full w-full -rotate-90" aria-hidden="true">
		<SvgElement
			as="circle"
			preset="progress.circular.track"
			cx="24"
			cy="24"
			r={radius}
			fill="none"
			stroke-width="4"
			class="stroke-input"
		/>
		{@render defaultCircularFill()}
	</svg>
{/snippet}

{#snippet defaultCircularFill()}
	<SvgElement
		as="circle"
		preset="progress.circular.fill"
		cx="24"
		cy="24"
		r={radius}
		fill="none"
		stroke-width="4"
		stroke-linecap="round"
		stroke-dasharray={circumference}
		stroke-dashoffset={strokeDashoffset}
		class={[
			'stroke-foreground origin-center duration-300',
			!isIndeterminate && 'transition-[stroke-dashoffset]',
			isIndeterminate && 'animate-progress-circular-indeterminate'
		]
			.filter(Boolean)
			.join(' ')}
	/>
{/snippet}

<style>
	@keyframes progress-circular-spin {
		0% {
			transform: rotate(0deg);
		}
		100% {
			transform: rotate(360deg);
		}
	}

	@keyframes progress-circular-dash {
		0% {
			stroke-dashoffset: 119;
		}
		50% {
			stroke-dashoffset: 30;
		}
		100% {
			stroke-dashoffset: 119;
		}
	}

	:global(.animate-progress-circular-indeterminate) {
		animation:
			progress-circular-spin 1.4s linear infinite,
			progress-circular-dash 1.4s ease-in-out infinite;
		transform-origin: center;
	}

	/* Reduced motion: no spin or dash sweep. A still arc pulsing in place still says "working". */
	@keyframes progress-circular-pulse {
		50% {
			opacity: 0.4;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		:global(.animate-progress-circular-indeterminate) {
			stroke-dashoffset: 90;
			animation: progress-circular-pulse 2.4s ease-in-out infinite;
		}
	}
</style>
