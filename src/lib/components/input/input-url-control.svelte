<script lang="ts">
	import { useControl } from './shared';
	import { hl } from './highlight';
	import SegmentedField from './segmented-field.svelte';
	import { parseUrlSegments, type UrlSegmentKind } from './segments';
	import type { InputUrlControlProps } from './types';

	let {
		class: klass = '',
		value = $bindable(''),
		placeholder = '',
		disabled = false,
		readonly = false,
		preset: presetKey = 'input.url',
		onchange = undefined,
		oninput = undefined,
		onvaluechange = undefined,
		...restProps
	}: InputUrlControlProps = $props();

	// No `class` here: `klass` goes to <SegmentedField>, which folds it against the bond itself.
	const control = useControl({
		preset: () => presetKey,
		restProps: () => restProps,
		type: () => 'url'
	});

	const segments = $derived(parseUrlSegments(value));

	const kindStyle: Record<UrlSegmentKind, string> = {
		protocol: hl('muted'),
		host: hl('primary', '; font-weight: 500'),
		port: hl('warning'),
		pathname: hl('secondary'),
		search: hl('info'),
		hash: hl('accent'),
		plain: hl('muted')
	};
</script>

<!--
  Two layers: transparent-text <input> on top (caret, selection, native editing)
  over a coloured overlay <span>. Shared markup/scroll-sync lives in <SegmentedField>.
-->
<SegmentedField
	type="text"
	inputmode="url"
	bind:value
	{segments}
	{kindStyle}
	{placeholder}
	{disabled}
	{readonly}
	class={klass}
	{control}
	{onchange}
	{oninput}
	{onvaluechange}
/>
