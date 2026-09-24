import { labelFrom } from '$ixirjs/ui/components/internal/labels';
import type { CalendarLabels } from './types';

/** The English defaults every `labels` key falls back to. Internal: not re-exported by the barrel. */
export const CALENDAR_LABELS: CalendarLabels = {
	calendar: 'Calendar'
};

/** One label: the consumer's override when given, else the English default. */
export const label = labelFrom(CALENDAR_LABELS);
