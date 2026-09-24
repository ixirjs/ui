<script lang="ts">
	import * as Scrollable from '$ixirjs/ui/components/scrollable/atoms';
	import type { ScrollablePresets } from '$ixirjs/ui/components/scrollable/types';

	let {
		disabled = false,
		label = undefined,
		presets = undefined,
		contentHeight = 600
	}: {
		disabled?: boolean;
		label?: string;
		presets?: ScrollablePresets;
		contentHeight?: number;
	} = $props();

	let scrollY = $state(0);
	let scrollHeight = $state(0);
	let clientHeight = $state(0);
</script>

<Scrollable.Root
	bind:scrollY
	bind:scrollHeight
	bind:clientHeight
	{disabled}
	{presets}
	data-testid="root"
	style="position: relative; height: 100px; width: 200px;"
>
	{#snippet children({ scrollable })}
		<Scrollable.Container
			data-testid="viewport"
			aria-label={label}
			style="height: 100px; width: 200px; overflow: auto;"
		>
			<Scrollable.Content>
				<div style="height: {contentHeight}px; width: 180px;">Scrollable body</div>
			</Scrollable.Content>
		</Scrollable.Container>
		<Scrollable.Track
			orientation="vertical"
			data-testid="track"
			style="position: absolute; top: 0; right: 0; width: 8px; height: 100px;"
		>
			<Scrollable.Thumb orientation="vertical" data-testid="thumb" style="width: 8px;" />
		</Scrollable.Track>

		<output data-testid="bond-scroll-y">{scrollable.props.scrollY}</output>
		<output data-testid="bond-scroll-height">{scrollable.props.scrollHeight}</output>
		<output data-testid="bond-client-height">{scrollable.props.clientHeight}</output>
		<output data-testid="bond-is-scrolling">{String(scrollable.props.isScrolling ?? false)}</output>
		<output data-testid="bond-can-scroll-y">{String(scrollable.canScrollY)}</output>
	{/snippet}
</Scrollable.Root>

<output data-testid="bound-scroll-y">{scrollY}</output>
<output data-testid="bound-scroll-height">{scrollHeight}</output>
<output data-testid="bound-client-height">{clientHeight}</output>
