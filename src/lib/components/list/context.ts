import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { ListPresets } from './types';

/** What `List.Root` shares with its parts: only the per-instance preset layers. */
export interface ListShared {
	readonly presets: ListPresets | undefined;
}

export const ListContext = Kernel.context<ListShared>('bond/list');
