import type { Component } from 'svelte';
import DocFamilyPage from '$docs/components/doc-family-page.svelte';

// A family's page: its own `content.svelte` when it has bespoke sections, else the generic page
// that reads everything off the model. Globbed lazily — an eager glob would pull all of them (their
// examples and prop tables) into one client chunk.
const bespoke = import.meta.glob<{ default: Component<any> }>(
	'/src/routes/docs/components/*/content.svelte'
);

/** The component that renders `slug`'s page, in either mode. Callers pass `{ contentType, slug, ex }`. */
export async function loadFamilyContent(slug: string): Promise<Component<any>> {
	const load = bespoke[`/src/routes/docs/components/${slug}/content.svelte`];
	return load ? (await load()).default : DocFamilyPage;
}
