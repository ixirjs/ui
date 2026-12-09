<script lang="ts">
	import type { DocContentProps } from '$docs/types';
	import { DocComponentPage } from '$docs/components';
	import { metadata } from '$lib/components/form/docs';
	import type { Frontmatter } from '$docs/md/frontmatter';

	let { contentType = 'html', ex }: DocContentProps = $props();

	const frontmatter: Frontmatter = {
		id: 'form',
		title: 'Form',
		category: 'components',
		depth: 'intermediate',
		prerequisites: [],
		related: []
	};
</script>

<DocComponentPage {contentType} {metadata} {frontmatter} {ex}></DocComponentPage>
