<script lang="ts">
	import type { DocContentProps } from '$docs/types';
	import { DocComponentPage } from '$docs/components';
	import type { PropsSection } from '$docs/components';
	import { portalOuterProps, portalSurfaceProps, activePortalProps, teleportProps } from './props';
	import { metadata } from '$lib/components/portal/docs';

	let { contentType = 'html', ex }: DocContentProps = $props();

	const apiSections: PropsSection[] = [
		{ label: 'Portal.Outer', presetKey: 'portal', props: portalOuterProps },
		{ label: 'Portal surface', presetKey: 'portal', props: portalSurfaceProps },
		{ label: 'ActivePortal', presetKey: 'portal', props: activePortalProps },
		{ label: 'Teleport', presetKey: 'portal', props: teleportProps }
	];
</script>

<DocComponentPage {contentType} {metadata} {apiSections} {ex}></DocComponentPage>
