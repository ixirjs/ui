<script lang="ts">
	import type { DocContentProps } from '$docs/types';
	import { DocComponentPage, DocSection } from '$docs/components';
	import { metadata } from '$lib/components/popover-dialog/docs';

	let { contentType = 'html', ex }: DocContentProps = $props();
</script>

<DocComponentPage {contentType} {metadata} {ex}>
	{#snippet extra()}
		<DocSection title="State and customization">
			<code>PopoverDialog.Root</code> owns the canonical <code>popover-dialog</code> profile. Its
			<code>children</code> snippet receives <code>popoverDialog</code>, typed as the
			<code>PopoverDialogBond</code> interface. Use bindable props and Bond commands, not a
			constructor or <code>factory</code> prop. The root handles teardown; see the
			<a href="/docs/migration">popup migration notes</a> for standalone authoring.
		</DocSection>
	{/snippet}
</DocComponentPage>
