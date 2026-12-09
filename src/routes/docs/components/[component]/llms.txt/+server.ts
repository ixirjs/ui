import { error } from '@sveltejs/kit';
import { families } from '$docs/model';
import { renderLlmContent } from '$docs/utils/render-llm';
import { loadExamples } from '$docs/utils/examples';
import { loadFamilyContent } from '$docs/utils/family-content';
import type { RequestHandler } from './$types';

// One route for every component page whose llms.txt is just its page rendered as markdown. A page
// needing frontmatter or hand-written text keeps its own static sibling route — SvelteKit resolves
// static segments before this dynamic one.
export const GET: RequestHandler = async ({ params }) => {
	if (!families.has(params.component))
		error(404, `No docs content for component "${params.component}"`);

	const text = renderLlmContent(await loadFamilyContent(params.component), {
		contentType: 'markdown',
		slug: params.component,
		ex: await loadExamples(params.component)
	});

	return new Response(text, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
