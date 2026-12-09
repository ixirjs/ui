<script lang="ts">
	import type { DocContentProps } from '$docs/types';
	import { DocComponentPage, DocSection } from '$docs/components';
	import { metadata } from '$lib/components/combobox/docs';

	let { contentType = 'html', ex }: DocContentProps = $props();
</script>

<DocComponentPage {contentType} {metadata} {ex}>
	{#snippet extra()}
		<DocSection title="State and customization">
			<code>Combobox.Root</code> owns the canonical <code>combobox</code> profile. Its
			<code>children</code> snippet receives <code>combobox</code>, typed as the
			<code>ComboboxBond</code> interface. Use bindable props and Bond commands, not a constructor
			or <code>factory</code> prop. The root handles teardown; see the
			<a href="/docs/migration">popup migration notes</a> for standalone authoring.
		</DocSection>
	{/snippet}
</DocComponentPage>
