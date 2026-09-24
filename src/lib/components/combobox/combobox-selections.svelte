<script lang="ts">
	import { Selections } from '$ixirjs/ui/components/select/atoms';
	import type { ComboboxSelectionsProps } from './types';

	// `Select.Selections` already reads the Bond's `allSelections`, free-text entries included.
	let { ...restProps }: ComboboxSelectionsProps = $props();
</script>

<Selections {...restProps} />
