import { error } from '@sveltejs/kit';
import { families } from '$docs/model';
import { loadExamples } from '$docs/utils/examples';
import { loadFamilyContent } from '$docs/utils/family-content';
import type { PageLoad } from './$types';

// One route for every component page. A family with bespoke sections keeps a `content.svelte`;
// every other renders the generic page from the model. A page needing a hand-written head keeps
// its own static sibling route — SvelteKit resolves static segments before this dynamic one.
export const load: PageLoad = async ({ params }) => {
	const meta = families.get(params.component)?.meta;
	if (!meta) error(404, `No docs content for component "${params.component}"`);

	return {
		Content: await loadFamilyContent(params.component),
		metadata: meta,
		slug: params.component,
		ex: await loadExamples(params.component)
	};
};
