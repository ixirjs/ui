<script lang="ts">
	import { fieldLabel } from './recipes.svelte';
	import type { FieldLabelProps } from '$ixirjs/ui/components/form/types';

	const props: FieldLabelProps = $props();
	const { el, leaf, args } = fieldLabel(() => props);
</script>

{@render leaf(el, props.children, args)}
