// Doc source for the MCP server.
//
// Docs are read in-process, never by fetching the deployed origin: the MCP handler has no reliable
// base URL at registration time, and `process.cwd()` has no `src/routes` in a built adapter output.
// import.meta.glob is resolved by Vite at build time, so the doc set is correct in dev and in
// production alike.
//
// Two sources, mirroring the routes themselves: a doc needing frontmatter or hand-written text has
// its own `llms.txt/+server.ts`; everything else is served by the dynamic `[section]` /
// `[component]` routes: guides off a `content.svelte`, components off the model.

import type { Component } from 'svelte';
import { renderLlmContent } from '$docs/utils/render-llm';
import { loadExamples } from '$docs/utils/examples';
import { loadFamilyContent } from '$docs/utils/family-content';
import { families } from '$docs/model';
import { createDocStore, readDocResponse } from './doc-store';

type LlmsRoute = { GET: () => Response | Promise<Response> };
type ContentModule = { default: Component };

const llmsRoutes = import.meta.glob<LlmsRoute>('/src/routes/docs/**/llms.txt/+server.ts');
const guideContent = import.meta.glob<ContentModule>('/src/routes/docs/*/llms.txt/content.svelte');

/** '/src/routes/docs/components/button/llms.txt/+server.ts' -> 'components/button'.
 *  The docs root ('/src/routes/docs/llms.txt/...') has no path left and becomes 'index'. */
export function slugOf(path: string): string {
	return path.slice('/src/routes/docs/'.length, -'/llms.txt/+server.ts'.length) || 'index';
}

const docLoaders = new Map<string, () => Promise<string>>();

// Own-handler docs first: a static route beats the dynamic one in SvelteKit, so it beats it here.
for (const [path, load] of Object.entries(llmsRoutes)) {
	// The dynamic routes are not docs themselves — their docs come from the content globs below.
	if (path.includes('/[')) continue;
	docLoaders.set(slugOf(path), async () => readDocResponse(await (await load()).GET()));
}

// `extra` is the per-page props beyond the mode — for components, the example loader its
// `<DocExample>`s read. Guides take none.
const renderContent =
	(load: () => Promise<ContentModule>, extra?: () => Promise<object>) => async () =>
		renderLlmContent((await load()).default, {
			contentType: 'markdown',
			...((await extra?.()) ?? {})
		});

// Components come from the model, so a family with no bespoke `content.svelte` is still served.
for (const name of families.keys()) {
	const slug = `components/${name}`;
	if (!docLoaders.has(slug))
		docLoaders.set(
			slug,
			renderContent(
				async () => ({ default: await loadFamilyContent(name) }),
				async () => ({ slug: name, ex: await loadExamples(name) })
			)
		);
}

for (const [path, load] of Object.entries(guideContent)) {
	const slug = path.split('/').at(-3)!;
	if (!docLoaders.has(slug)) docLoaders.set(slug, renderContent(load));
}

/** Every doc slug, sorted. Includes the 'components/<name>' entries. */
export const docSlugs = [...docLoaders.keys()].sort();

export const guideSlugs = docSlugs.filter((slug) => !slug.startsWith('components/'));

export const componentSlugs = docSlugs
	.filter((slug) => slug.startsWith('components/'))
	.map((slug) => slug.slice('components/'.length));

// Rendering a doc means rendering a Svelte component to string. Docs are static per deploy,
// so cache for the process lifetime.
export const readDocResult = createDocStore(docLoaders, (slug, error) => {
	console.error(`[MCP Error] Failed to render doc: ${slug}`, error);
});

/** Rendered markdown for `slug`, or null when the slug is unknown or its route threw. */
export async function readDoc(slug: string): Promise<string | null> {
	const result = await readDocResult(slug);
	return result.status === 'found' ? result.content : null;
}
