<script lang="ts">
	import { presetCodeFor } from '$docs/preset-code';
	import type { DocContentProps } from '$docs/types';
	import { DocComponentPage, DocCode, DocOnly } from '$docs/components';
	import { metadata } from '$lib/components/alert/docs';

	let { contentType = 'html', ex }: DocContentProps = $props();
</script>

<DocComponentPage {contentType} {metadata} {ex}>
	{#snippet preset()}
		<DocCode lang="typescript" code={presetCodeFor('alert') ?? ''} />
		<DocOnly for="markdown">
			**Available Preset Keys:** `alert`, `alert.icon`, `alert.title`, `alert.description`,
			`alert.content`, `alert.actions`, `alert.close`
		</DocOnly>
	{/snippet}
</DocComponentPage>
