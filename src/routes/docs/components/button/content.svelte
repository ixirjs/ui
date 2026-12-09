<script lang="ts">
	import { presetCodeFor } from '$docs/preset-code';
	import type { DocContentProps } from '$docs/types';
	import { DocComponentPage, DocCode, DocOnly } from '$docs/components';
	import { metadata } from '$lib/components/button/docs';
	import type { Frontmatter } from '$docs/md/frontmatter';

	let { contentType = 'html', ex }: DocContentProps = $props();

	const frontmatter: Frontmatter = {
		id: 'button',
		title: 'Button Component',
		category: 'components',
		depth: 'beginner',
		prerequisites: ['atoms', 'styling'],
		related: ['variants', 'preset']
	};
</script>

<DocComponentPage {contentType} {metadata} {frontmatter} {ex}>
	{#snippet preset()}
		<DocOnly for="html">
			<p class="text-muted-foreground mb-4 text-sm">
				Customize the default styles by defining presets in your configuration:
			</p>
		</DocOnly>
		<DocCode lang="typescript" code={presetCodeFor('button') ?? ''} />
	{/snippet}
</DocComponentPage>
