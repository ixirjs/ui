import { labelFrom } from '$ixirjs/ui/components/internal/labels';
import type { DatePickerLabels } from './types';

/** The English defaults every `labels` key falls back to. Internal: not re-exported by the barrel. */
export const DATE_PICKER_LABELS: DatePickerLabels = {
	calendar: 'Calendar',
	chooseDate: 'Choose date',
	trigger: 'Date picker',
	previousMonth: 'Previous month',
	nextMonth: 'Next month',
	previousYear: 'Previous year',
	nextYear: 'Next year',
	selectMonth: (month) => `Select ${month}`,
	selectYear: (year) => `Select year ${year}`
};

/** One label: the consumer's override when given, else the English default. */
export const label = labelFrom(DATE_PICKER_LABELS);
