import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { TextareaPresets } from './types';

/**
 * What a Textarea.Root shares with its input: only the per-instance preset layers. Textarea owns no
 * other state, so this is a plain object rather than a Bond; a bare `Textarea.Input` (or one used
 * as `Field.Control`'s `base`) simply finds none.
 */
export const TextareaContext = Kernel.context<{ readonly presets?: TextareaPresets | undefined }>(
	'bond/textarea'
);
