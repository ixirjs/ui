import { labelFrom } from '$ixirjs/ui/components/internal/labels';
import type { ToastLabels } from './types';

/** The English defaults every `labels` key falls back to. Internal: not re-exported by the barrel. */
export const TOAST_LABELS: ToastLabels = {
	close: 'Dismiss notification'
};

/** One label: the consumer's override when given, else the English default. */
export const label = labelFrom(TOAST_LABELS);
