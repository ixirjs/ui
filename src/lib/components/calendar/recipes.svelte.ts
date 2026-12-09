/**
 * Calendar's day as a plain function — the one definition of its `Kernel.element` config.
 * `calendar-day.svelte` calls it; the `ixir()` Vite plugin's fusion calls the same recipe from a
 * generated component per static `<Calendar.Day>` (`fuse.json`). The day is the part a calendar
 * renders 42 times, so it is the unit; Root, Header and Body render their own markup (rows,
 * `{#each}`) that a fused template cannot express, and stay components.
 */
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import { addDays, addMonths, isBefore, isSameDay, isWithinInterval } from '$ixirjs/ui/utils/date';
import { cn } from '$ixirjs/ui/utils';
import type { PresetLike } from '$ixirjs/ui/preset';
import { CalendarContext } from './bond.svelte';
import type { CalendarDayProps, Day } from './types';

type Props = () => Record<string, unknown>;

/** The day's own props, each read live through a thunk. Defaults are applied here. */
export type CalendarDayInput = {
	readonly day: () => Day;
	readonly as: () => CalendarDayProps['as'];
	readonly onclick: () => CalendarDayProps['onclick'];
};

/**
 * What the default cell renders from, read through getters so it stays live. A class, not an
 * object literal with accessors: that takes V8's slow define path, which measured +10% SSR on a
 * calendar (one per day, 42 days a month).
 */
export class CalendarDayView {
	constructor(
		private readonly input: CalendarDayInput,
		private readonly selected: () => boolean
	) {}
	get day() {
		return this.input.day();
	}
	get isSelected() {
		return this.selected();
	}
}

/**
 * `id` is unused: a day derives its id from the calendar's. Returns the shape fusion expects of a
 * dispatching root — `args` is the default cell's view; `bodyArg` is what consumer children get.
 */
export function calendarDay(_id: string, input: CalendarDayInput, rest: Props) {
	const calendarBond = CalendarContext.get();

	const selectedDateStart = $derived(calendarBond?.props.start);
	const selectedDateEnd = $derived(calendarBond?.props.end);

	const isSelected = $derived.by(() => {
		const day = input.day();
		if (selectedDateEnd && selectedDateStart) {
			return isWithinInterval(day.date, { end: selectedDateEnd, start: selectedDateStart });
		}

		return !!(selectedDateStart && isSameDay(day.date, selectedDateStart));
	});

	// Roving tabindex: one scalar compared per day, so a focus move re-renders two days, not the grid.
	const isTabStop = $derived(calendarBond?.tabStop === input.day().id);
	// Gated the same way: the selection reads the bond's value/range, which every day would
	// otherwise re-read on each pick. Not `isSelected` — that follows `start`/`end`, a different source.
	const isAriaSelected = $derived(calendarBond?.isDaySelected(input.day()) ?? false);

	// APG date-picker grid keys. Weeks start on Sunday, as the grid does.
	function keyTarget(event: KeyboardEvent, date: Date, rtl: boolean): Date | undefined {
		switch (event.key) {
			case 'ArrowLeft':
				return addDays(date, rtl ? 1 : -1);
			case 'ArrowRight':
				return addDays(date, rtl ? -1 : 1);
			case 'ArrowUp':
				return addDays(date, -7);
			case 'ArrowDown':
				return addDays(date, 7);
			case 'Home':
				return addDays(date, -date.getDay());
			case 'End':
				return addDays(date, 6 - date.getDay());
			case 'PageUp':
				return addMonths(date, event.shiftKey ? -12 : -1);
			case 'PageDown':
				return addMonths(date, event.shiftKey ? 12 : 1);
		}
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.defaultPrevented || !calendarBond) return;
		const day = input.day();
		const node = event.currentTarget as HTMLElement;
		if (event.key === 'Enter' || event.key === ' ') {
			// A disabled day is focusable (APG) but never selectable; a native button clicks itself.
			if (day.disabled) event.preventDefault();
			else if (!(node instanceof HTMLButtonElement)) {
				event.preventDefault();
				node.click();
			}
			return;
		}
		const target = keyTarget(event, day.date, getComputedStyle(node).direction === 'rtl');
		if (!target) return;
		event.preventDefault();
		calendarBond.moveFocus(target, node.getRootNode() as Document | ShadowRoot);
	}

	function onfocus() {
		calendarBond?.focusDay(input.day().date);
	}

	function handleClick() {
		const day = input.day();
		if (day.disabled) return;

		if (calendarBond?.props.type === 'range') {
			const start = calendarBond?.props.start;
			if (!start) {
				calendarBond?.selectStart(new Date(day.date));
				return;
			}

			if (isBefore(new Date(day.date), new Date(start))) {
				calendarBond?.selectStart(new Date(day.date));
				return;
			}

			calendarBond?.selectEnd(new Date(day.date));
		} else {
			calendarBond?.selectStart(new Date(day.date));
		}
	}

	const el = Kernel.element(rest, {
		preset: 'calendar.day',
		class:
			'calendar-day text-foreground/80 aspect-square cursor-pointer hover:bg-accent hover:text-accent-foreground',
		state: calendarBond,
		as: () => input.as() ?? 'button',
		// DatePicker hands each day its `presets.day` layer as a prop.
		layer: () => (rest() as { presetLayer?: PresetLike }).presetLayer,
		attrs: () => {
			const day = input.day();
			const onclick = input.onclick();
			const attrs: Record<string, unknown> = {
				// State modifiers, between the base and the preset — selected overrides, disabled fades.
				class: cn(
					day.weekend && 'text-primary',
					day.today && 'font-semibold z-1',
					day.offmonth && 'text-muted-foreground/50 bg-muted/50 hover:text-muted-foreground/70',
					isSelected && [
						'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground transition-colors duration-100',
						day.offmonth && 'bg-primary/80',
						day.weekend && 'bg-primary/90'
					],
					day.disabled && 'pointer-events-none opacity-25'
				),
				'data-disabled': day.disabled,
				'data-prec': day.fromPreviousMonth,
				'data-next': day.fromNextMonth,
				'data-offmonth': day.offmonth,
				'data-weekend': day.weekend,
				'data-today': day.today,
				'data-selected': isSelected
			};
			// Assigned in render order rather than spread: no throwaway object per day.
			if (calendarBond) {
				attrs.id = calendarBond.dayId(day);
				attrs.role = 'gridcell';
				attrs['aria-selected'] = isAriaSelected;
				attrs['aria-disabled'] = day.disabled;
				attrs.tabindex = isTabStop ? 0 : -1;
				attrs.onkeydown = onkeydown;
				attrs.onfocus = onfocus;
			}
			// `onclick` defaults to the part's own handler and a consumer's REPLACES it (never
			// composes): the week-picker story writes its own range on click and must not also
			// select the day.
			attrs.onclick = onclick === undefined ? handleClick : onclick;
			return attrs;
		}
	});
	// Built once at init, never inside a tracked boundary (anchor-diet A3's constraint).
	const bodyArg = { calendar: calendarBond! };
	const view = new CalendarDayView(input, () => isSelected);
	// Bound once: an identifier callee in `{@render}` compiles to a direct call — no snippet block, no
	// hydration anchor. `as` is why this part dispatches at all.
	return { bond: calendarBond, el, leaf: Kernel.render(el), args: view, bodyArg };
}
