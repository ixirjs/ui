<script lang="ts">
	import type { DocContentProps } from '$docs/types';
	import { DocComponentPage } from '$docs/components';
	import type { PropsSection } from '$docs/components';
	import { htmlElementProps, svgElementProps, htmlElementEventProps, elementProps } from './props';
	import { metadata } from '$lib/kernel/element/docs';

	let { contentType = 'html', ex }: DocContentProps = $props();

	const apiSections: PropsSection[] = [
		{ label: 'HtmlElement', presetKey: 'element', props: htmlElementProps },
		{ label: 'SvgElement', presetKey: 'element', props: svgElementProps },
		{ label: 'Element events', presetKey: 'element', props: htmlElementEventProps },
		{ label: 'Shared element props', presetKey: 'element', props: elementProps }
	];
</script>

<DocComponentPage {contentType} {metadata} {apiSections} {ex}></DocComponentPage>
