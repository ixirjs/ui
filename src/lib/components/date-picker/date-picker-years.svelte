<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { animate } from '$ixirjs/ui/authoring';
	import { setYear } from '$ixirjs/ui/utils/date';
	import { cn } from '$ixirjs/ui/utils';
	import { DatePickerContext } from './bond.svelte';
	import { label } from './labels';
	import type { DatePickerYearsProps } from './types';
	import { Icon } from '$ixirjs/ui/components/icon';

	const datePicker = DatePickerContext.getOrThrow(
		'<DatePicker.Years /> must be used within a <DatePicker.Root />'
	);

	const pivote = $derived(datePicker?.props.pivote ?? new Date());

	let pivoteYear = $derived(pivote.getFullYear());

	// Today's year gets the ring (unless it is the selected one). Fixed per render: a year boundary
	// crossed while the picker is open is not worth an interval.
	const currentYear = new Date().getFullYear();
	const labels = $derived(datePicker.props.textLabels);

	// 12-year grid: pivot −5 through pivot +6.
	const yearsGrid = $derived.by(() => {
		const years = [];
		const startYear = pivoteYear - 5;
		for (let i = 0; i < 12; i++) {
			years.push(startYear + i);
		}
		return years;
	});

	let {
		as = undefined,
		base = undefined,
		presetLayer = undefined,
		...restProps
	}: DatePickerYearsProps = $props();

	let scrollTimeout: ReturnType<typeof setTimeout> | undefined = undefined;
	// A wheel debounce still pending at teardown must not write into a destroyed picker.
	$effect(() => () => clearTimeout(scrollTimeout));

	function enter(node: HTMLElement) {
		animate(
			node,
			{
				scale: [0.8, 1]
			},
			{ duration: 100 / 1000, ease: 'circOut' }
		);
		return {
			duration: 100
		};
	}

	function exit(node: HTMLElement) {
		animate(
			node,
			{
				scale: 0.8
			},
			{ duration: 100 / 1000, ease: 'circOut' }
		);
		return {
			duration: 100
		};
	}

	function handlePreviousYear() {
		pivoteYear = pivoteYear - 1;
	}

	function handleNextYear() {
		pivoteYear = pivoteYear + 1;
	}

	function handleYearSelect(year: number) {
		if (!datePicker?.props.pivote) return;
		const current = datePicker.props.pivote;
		datePicker.props.pivote = setYear(current, year);

		datePicker.closeYearsPicker();
	}

	function handleWheel(event: WheelEvent) {
		event.preventDefault();

		if (scrollTimeout) {
			clearTimeout(scrollTimeout);
		}

		// Debounce so rapid wheel deltas don't skip years.
		scrollTimeout = setTimeout(() => {
			const direction = event.deltaY > 0 ? 1 : -1; // scroll down = next year
			pivoteYear = pivoteYear + direction;
		}, 50);
	}
	// The picker's own fade, hoisted out of the markup: the inline arrows rebuilt a closure pair on
	// every render of an overlay whose animation never varies.
	function fadeIn(node: HTMLElement) {
		animate(node, { opacity: [0, 1] }, { duration: 100 / 1000, ease: 'anticipate' });
		return { duration: 100 };
	}

	function fadeOut(node: HTMLElement) {
		animate(node, { opacity: 0 }, { duration: 100 / 1000, ease: 'anticipate' });
		return { duration: 100 };
	}

	// The inner panel carries no consumer props of its own.
	const EMPTY_PROPS = {};

	// Element seams instead of component boundaries. Declared here, not in the snippet: the seam owns
	// effects and must be created during init, and a snippet body is not init.
	const overlayEl = Kernel.element(() => restProps, {
		preset: 'datepicker.years',
		class: 'absolute inset-0 z-2 flex flex-col gap-2 bg-inherit opacity-0',
		state: datePicker,
		as: () => as,
		base: () => base,
		layer: () => presetLayer,
		motion: () => ({ enter: fadeIn, exit: fadeOut }),
		attrs: () => ({ onwheel: handleWheel })
	});

	const panelEl = Kernel.element(() => EMPTY_PROPS, {
		class: 'flex flex-1 flex-col',
		motion: () => ({ enter, exit })
	});

	// Bound once: an identifier callee in `{@render}` compiles to a direct call — no snippet block, no
	// hydration anchor. A part whose props turn rich after init keeps this leaf (trade-off accepted, 2026-08-26).
	const leaf_overlayEl = Kernel.render(overlayEl);
	const leaf_panelEl = Kernel.render(panelEl);
</script>

{@render (datePicker.isYearsPickerOpen ? yearsPicker : undefined)?.()}

{#snippet yearsPicker()}
	{@render leaf_overlayEl(overlayEl, yearsOverlay)}
{/snippet}

{#snippet yearsOverlay()}
	{@render leaf_panelEl(panelEl, yearsPanel)}
{/snippet}

{#snippet yearsPanel()}
	<nav
		class="border-border text-foreground flex h-12 items-center justify-between gap-2 border-b px-2 py-2"
	>
		<button
			type="button"
			class="hover:bg-foreground/10 active:bg-foreground/20 flex size-8 cursor-pointer items-center justify-center rounded-md transition-colors"
			onclick={handlePreviousYear}
			aria-label={label(labels, 'previousYear')}
		>
			{@render (datePicker.props.previousIcon ?? previousIcon)()}
		</button>

		<div class="flex-1"></div>

		<button
			type="button"
			class="hover:bg-foreground/10 active:bg-foreground/20 flex size-8 cursor-pointer items-center justify-center rounded-md transition-colors"
			onclick={handleNextYear}
			aria-label={label(labels, 'nextYear')}
		>
			{@render (datePicker.props.nextIcon ?? nextIcon)()}
		</button>
	</nav>

	<div class="grid flex-1 grid-cols-4 gap-1 px-2 py-2">
		{#each yearsGrid as year, i (i)}
			{@const isSelected = year === pivote.getFullYear()}
			{@const isCurrent = year === currentYear}
			<button
				type="button"
				class={cn(
					'hover:bg-foreground/10 active:bg-foreground/20 rounded-md px-3 py-2 text-sm transition-colors',
					isSelected && 'bg-primary text-primary-foreground hover:bg-primary/90',
					isCurrent && !isSelected && 'ring-foreground/20 ring-1'
				)}
				onclick={() => handleYearSelect(year)}
				aria-label={label(labels, 'selectYear')(year)}
				aria-current={isSelected ? 'date' : undefined}
			>
				{year}
			</button>
		{/each}
	</div>
{/snippet}

{#snippet previousIcon()}
	<Icon class="size-5">
		<svg
			xmlns="http://www.w3.org/2000/svg"
			class="size-full"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="M15 18l-6-6 6-6" />
		</svg>
	</Icon>
{/snippet}

{#snippet nextIcon()}
	<Icon class="size-5">
		<svg
			xmlns="http://www.w3.org/2000/svg"
			class="size-full"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="M9 18l6-6-6-6" />
		</svg>
	</Icon>
{/snippet}
