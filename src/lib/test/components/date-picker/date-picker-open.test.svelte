<script lang="ts">
	// An open DatePicker with its calendar panel mounted, for locale/label/icon specs.
	import { DatePicker } from '$ixirjs/ui/components/date-picker';
	import { Root } from '$ixirjs/ui/components/root';
	import type { DatePickerRootProps } from '$ixirjs/ui/components/date-picker/types';

	let props: Omit<DatePickerRootProps, 'children' | 'open'> = $props();
</script>

<Root>
	<DatePicker.Root open {...props}>
		<DatePicker.Trigger>Pick</DatePicker.Trigger>
		<DatePicker.Calendar />
	</DatePicker.Root>
</Root>
