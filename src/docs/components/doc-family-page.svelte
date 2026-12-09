<script lang="ts">
	import DocComponentPage from './doc-component-page.svelte';
	import type { DocMode } from '$docs/context/doc-mode.svelte';
	import { families } from '$docs/model';
	import type { ExampleFn } from '$docs/utils/example-loader';

	// The page every family gets without a bespoke `content.svelte`: all of it reads off the model.
	let {
		contentType = 'html',
		slug,
		ex
	}: { contentType?: DocMode; slug: string; ex: ExampleFn } = $props();

	const meta = $derived(families.get(slug)!.meta);
</script>

<DocComponentPage {contentType} metadata={meta} {ex} />
