<script module lang="ts">
	// The default cell, exported so a fused day (`fuse.json` `fallback`) renders the same snippet the
	// shipped part does. It reads the day through the recipe's view, not instance state.
	import { cn } from '$ixirjs/ui/utils';
	import type { CalendarDayView } from './recipes.svelte';

	export { defaultDay };
</script>

<script lang="ts">
	import { calendarDay } from './recipes.svelte';
	import type { CalendarDayProps } from './types';

	let {
		day,
		as = 'button',
		children = undefined,
		onclick = undefined,
		...restProps
	}: CalendarDayProps = $props();

	const { el, leaf, args, bodyArg } = calendarDay(
		'',
		{ day: () => day, as: () => as, onclick: () => onclick },
		() => restProps
	);
</script>

{@render leaf(el, children ?? defaultDay, children ? bodyArg : args)}

{#snippet defaultDay(view: CalendarDayView)}
	<div
		class={cn(
			'value flex items-center justify-center size-full transition-colors duration-100',
			view.day.today && ['outline-primary outline-2', view.isSelected && 'outline-offset-3']
		)}
	>
		<span>{view.day.dayOfMonth}</span>
	</div>
{/snippet}
