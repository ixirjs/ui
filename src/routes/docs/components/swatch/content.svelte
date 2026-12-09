<script lang="ts">
	import type { DocContentProps } from '$docs/types';
	import { DocComponentPage, DocCallout } from '$docs/components';
	import { metadata } from '$lib/components/swatch/docs';
	import type { Frontmatter } from '$docs/md/frontmatter';

	let { contentType = 'html', ex }: DocContentProps = $props();

	const frontmatter: Frontmatter = {
		id: 'swatch',
		title: 'Swatch',
		category: 'components',
		depth: 'beginner',
		prerequisites: [],
		related: ['input']
	};
</script>

<DocComponentPage {contentType} {metadata} {frontmatter} {ex}>
	{#snippet installationNote()}
		<DocCallout variant="info" title="Used inside Input">
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a
				href="/docs/components/input"
				class="text-foreground underline underline-offset-4 hover:no-underline">Input.ColorSwatch</a
			>
			is a bond-connected wrapper around this standalone
			<code class="bg-muted rounded px-1.5 py-0.5 text-xs">Swatch</code>. When placed inside
			<code class="bg-muted rounded px-1.5 py-0.5 text-xs">Input.Root</code>
			next to
			<code class="bg-muted rounded px-1.5 py-0.5 text-xs">Input.ColorControl</code>, it reads the
			current color from the bond automatically — no
			<code class="bg-muted rounded px-1.5 py-0.5 text-xs">color</code> prop needed.
		</DocCallout>
	{/snippet}
</DocComponentPage>
