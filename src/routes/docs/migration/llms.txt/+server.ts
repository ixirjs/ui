import Page from './template.svelte';

import type { Frontmatter } from '$docs/md/frontmatter';
import { renderLlmContent } from '$docs/utils/render-llm';

const frontmatter: Frontmatter = {
	id: 'migration',
	title: 'Migration Guide',
	category: 'getting-started',
	depth: 'intermediate',
	prerequisites: ['bonds', 'crafting'],
	related: ['bonds', 'crafting', 'extending']
};

export function GET() {
	const text = renderLlmContent(Page as never, { frontmatter });

	return new Response(text, {
		headers: { 'Content-Type': 'text/markdown; charset=utf-8' }
	});
}
