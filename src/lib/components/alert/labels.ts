import { labelFrom } from '$ixirjs/ui/components/internal/labels';
import type { AlertLabels } from './types';

/** The English defaults every `labels` key falls back to. Internal: not re-exported by the barrel. */
export const ALERT_LABELS: AlertLabels = {
	close: 'Dismiss alert'
};

/** One label: the consumer's override when given, else the English default. */
export const label = labelFrom(ALERT_LABELS);
