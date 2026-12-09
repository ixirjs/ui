<script lang="ts">
	// Fusion's Calendar cases: the unit is one day. A body with its default days (fused inside
	// `calendar-body.svelte` itself), a consumer day with the default cell, one retagged with its own
	// children and handler, and a range calendar whose days are selected across an interval.
	import { Calendar, type Day } from '$ixirjs/ui/components/calendar';

	let { type = 'single' }: { type?: 'single' | 'range' } = $props();
	const pivote = new Date(2026, 2, 15);
	const range: [Date, Date] = [new Date(2026, 2, 10), new Date(2026, 2, 12)];
	let picked = $state(0);
</script>

<Calendar.Root {pivote} value={pivote}>
	<Calendar.Header />
	<Calendar.Body weekday={undefined} />
</Calendar.Root>
<Calendar.Root {pivote} {range} {type}>
	<Calendar.Body weekday={undefined}>
		{#snippet children({ day }: { day: Day })}
			{#if day.dayOfMonth === 1}
				<Calendar.Day {day} as="div" class="first" onclick={() => picked++}>
					first {picked}
				</Calendar.Day>
			{:else}
				<Calendar.Day {day} />
			{/if}
		{/snippet}
	</Calendar.Body>
</Calendar.Root>
