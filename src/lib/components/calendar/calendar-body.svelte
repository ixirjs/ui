<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { CalendarContext } from './bond.svelte';
	import CalendarDay from './calendar-day.svelte';
	import type { Day } from './types';

	let {
		weekday,
		// When false, off-month padding days (trailing prev-month / leading next-month)
		// are not rendered as real days — fully-off-month weeks are dropped and the
		// remaining boundary off-month cells become inert placeholders. Use this for
		// multi-month / range views where those dates already appear in the adjacent panel.
		outsideDays = true,
		// DatePicker hands this grid its `presets.body` layer as a prop.
		presetLayer = undefined,
		children = undefined,
		...restProps
	} = $props();

	const calendarBond = CalendarContext.getOrThrow(
		'<Calendar.Body /> must be used within a <Calendar.Root />'
	);
	const currentMonth = $derived(calendarBond.props.currentMonth);

	// Weeks to lay out, one `row` each: with outsideDays the full 6-week grid; otherwise drop any
	// week that is entirely off-month (the redundant all-next/prev-month row). Boundary off-month
	// days are kept here and rendered as blank cells below so the columns stay put.
	const weeks = $derived.by(() => {
		const days: Day[] = currentMonth?.days ?? [];
		const weeks: Day[][] = [];
		for (let i = 0; i < days.length; i += 7) {
			const week = days.slice(i, i + 7);
			if (outsideDays || week.some((day) => !day.offmonth)) weeks.push(week);
		}
		return weeks;
	});

	// Full weekday names for the grid's own column headers. The visible `Calendar.Header` sits
	// outside the grid (it is a sibling part), so it is hidden from assistive tech and this row,
	// visually hidden, is what a screen reader announces per column.
	const columnHeaders = $derived(
		(currentMonth?.days ?? [])
			.slice(0, 7)
			.map((day) =>
				day.date.toLocaleDateString(calendarBond.props.locale ?? 'en-US', { weekday: 'long' })
			)
	);

	// The grid is named with `aria-label` rather than `aria-labelledby`: it used to reference a
	// `calendar-month-label-*` element this family never rendered, so it had no accessible name.
	// Full month and year ("March 2026"), in the calendar's locale: a short month alone is ambiguous
	// across years.
	const el = Kernel.element(() => restProps, {
		preset: 'calendar.body',
		class: 'col-span-full grid w-full grid-cols-subgrid',
		state: calendarBond,
		layer: () => presetLayer,
		attrs: () => {
			// `start` is the grid's first cell, often in the previous month; any in-month day names it.
			const inMonth = calendarBond.props.currentMonth?.days.find((day) => !day.offmonth);
			return {
				id: calendarBond.bodyId,
				role: 'grid',
				...(inMonth
					? {
							'aria-label': inMonth.date.toLocaleDateString(calendarBond.props.locale ?? 'en-US', {
								month: 'long',
								year: 'numeric'
							})
						}
					: {})
			};
		}
	});
</script>

<div {...el.attrs}>
	<div role="row" class="sr-only">
		{#each columnHeaders as name, i (i)}
			<div role="columnheader">{name}</div>
		{/each}
	</div>
	{#each weeks as week (week[0]!.id)}
		<div role="row" class="col-span-full grid grid-cols-subgrid">
			{#each week as day (day.id)}
				{@render (!outsideDays && day.offmonth ? hiddenDay : children ? consumerDay : defaultDay)(
					day
				)}
			{/each}
		</div>
	{/each}
</div>

<!-- Declared outside the {#each}, so each takes the day it renders. -->
{#snippet hiddenDay()}
	<div role="gridcell"></div>
{/snippet}

{#snippet consumerDay(day: Day)}
	{@render children?.({ day })}
{/snippet}

{#snippet defaultDay(day: Day)}
	<CalendarDay {day} onclick={() => calendarBond.selectStart(new Date(day.date))} />
{/snippet}
