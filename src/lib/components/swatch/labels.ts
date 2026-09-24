import { labelFrom } from '$ixirjs/ui/components/internal/labels';
import type { SwatchLabels } from './types';

/** The English defaults every `labels` key falls back to. Internal: not re-exported by the barrel. */
export const SWATCH_LABELS: SwatchLabels = {
	empty: 'No color',
	color: (color) => `Color: ${color}`
};

/** One label: the consumer's override when given, else the English default. */
export const label = labelFrom(SWATCH_LABELS);
