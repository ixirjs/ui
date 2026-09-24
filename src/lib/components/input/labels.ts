import { labelFrom } from '$ixirjs/ui/components/internal/labels';
import type { InputLabels } from './types';

/** The English defaults every `labels` key falls back to. Internal: not re-exported by the barrel. */
export const INPUT_LABELS: InputLabels = {
	showPassword: 'Show password',
	hidePassword: 'Hide password',
	decrement: 'Decrement',
	increment: 'Increment',
	chooseFile: 'Choose file…',
	clearFiles: 'Clear file selection',
	filesSelected: (count) => `${count} files selected`,
	oneTimePassword: 'One-time password',
	color: 'Color',
	time: 'Time',
	date: 'Date',
	dateTime: 'Date and time',
	month: 'Month',
	day: 'Day',
	year: 'Year',
	hours: 'Hours',
	minutes: 'Minutes',
	seconds: 'Seconds',
	period: 'AM/PM'
};

/** One label: the consumer's override when given, else the English default. */
export const label = labelFrom(INPUT_LABELS);
