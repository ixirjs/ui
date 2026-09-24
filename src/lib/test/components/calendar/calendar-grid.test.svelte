<script lang="ts">
	// Calendar.Root composed with its weekday row and day grid, the shape a11y specs assert on.
	import { CalendarRoot, CalendarHeader, CalendarBody } from '$ixirjs/ui/components/calendar';
	import type { CalendarRootProps } from '$ixirjs/ui/components/calendar';

	let { dir = undefined, ...props }: CalendarRootProps & { dir?: 'ltr' | 'rtl' } = $props();
</script>

<div {dir}>
	<CalendarRoot {...props}>
		<CalendarHeader />
		<CalendarBody weekday={undefined} />
	</CalendarRoot>
</div>
