<script lang="ts">
	import type { DocContentProps } from '$docs/types';
	import { DocComponentPage, DocSection } from '$docs/components';
	import { metadata } from '$lib/components/dialog/docs';

	let { contentType = 'html', ex }: DocContentProps = $props();
</script>

<DocComponentPage {contentType} {metadata} {ex}>
	{#snippet extra()}
		<DocSection title="Portal containment">
			Dialog content resolves its target in this order: an explicit <code>portal</code>, the ambient
			portal supplied by its host, then <code>root.l0</code>. Nested overlays therefore remain
			scoped to the dialog's host instead of detaching to <code>document.body</code>.
		</DocSection>
	{/snippet}
</DocComponentPage>
