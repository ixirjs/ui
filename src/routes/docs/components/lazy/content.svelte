<script lang="ts">
	import type { DocContentProps } from '$docs/types';
	import { DocComponentPage } from '$docs/components';
	import type { PropsSection } from '$docs/components';
	import { lazyProps, lazyOwnProps } from './props';
	import { metadata } from '$lib/components/lazy/docs';

	let { contentType = 'html', ex }: DocContentProps = $props();

	const apiSections: PropsSection[] = [
		{ label: 'Lazy', presetKey: 'lazy', props: lazyProps },
		{ label: 'Lazy own props', presetKey: 'lazy', props: lazyOwnProps }
	];
</script>

<DocComponentPage {contentType} {metadata} {apiSections} {ex}></DocComponentPage>
