<script lang="ts">
	import { fieldHelperText } from './recipes.svelte';
	import type { FieldTextProps } from '$ixirjs/ui/components/form/types';

	const props: FieldTextProps = $props();
	const { el, leaf, args } = fieldHelperText(() => props);
</script>

{@render leaf(el, props.children, args)}
