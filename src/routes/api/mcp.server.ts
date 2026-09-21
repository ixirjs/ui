import { createMcpHandler } from 'mcp-handler';
import { z } from 'zod';
import { componentSlugs, docSlugs, guideSlugs, readDocResult } from './docs';

// MCP server for @ixirjs/ui. Serves the docs site's own llms.txt content (see ./docs.ts)
// plus the authoring guidance that lives nowhere else — the prompts and craft-component.

function text(body: string) {
	return { content: [{ type: 'text' as const, text: body }] };
}

export const handler = createMcpHandler(
	(server) => {
		server.registerTool(
			'list-docs',
			{
				description:
					'List every documentation page and component available from this server, by slug. Pass a slug to get-doc or get-component-info.',
				inputSchema: {}
			},
			() =>
				text(
					`# @ixirjs/ui docs\n\n## Guides (${guideSlugs.length})\n\n` +
						guideSlugs.map((slug) => `- ${slug}`).join('\n') +
						`\n\n## Components (${componentSlugs.length})\n\n` +
						componentSlugs.map((name) => `- ${name}`).join('\n') +
						`\n\nUse get-doc <slug> for a guide, get-component-info <name> for a component.`
				)
		);

		server.registerTool(
			'get-doc',
			{
				description: `Read a documentation page by slug. Available: ${guideSlugs.join(', ')}`,
				inputSchema: {
					slug: z.string().min(1).describe('Doc slug, e.g. "preset", "variants", "crafting"')
				}
			},
			async ({ slug }) => {
				const result = await readDocResult(slug.toLowerCase().trim());
				return result.status === 'found'
					? text(result.content)
					: toolError(
							result.status === 'failed'
								? `Doc "${slug}" could not be loaded. Please retry.`
								: `Doc "${slug}" not found. Use list-docs to see available slugs.`
						);
			}
		);

		server.registerTool(
			'get-component-info',
			{
				description:
					'Get detailed information about a specific component including API, usage, and examples',
				inputSchema: {
					name: z.string().min(1, 'Component name cannot be empty')
				}
			},
			async ({ name }) => {
				const lowercaseName = name?.toLowerCase().trim();
				if (!lowercaseName || !/^[a-z0-9-]+$/.test(lowercaseName)) {
					return toolError(
						'Invalid component name. Use lowercase letters, numbers, and hyphens only.'
					);
				}

				const result = await readDocResult(`components/${lowercaseName}`);
				return result.status === 'found'
					? text(result.content)
					: toolError(
							result.status === 'failed'
								? `Component "${lowercaseName}" could not be loaded. Please retry.`
								: `Component "${lowercaseName}" not found. Available: ${componentSlugs.join(', ')}`
						);
			}
		);

		server.registerTool(
			'search-docs',
			{
				description:
					'Full-text search across every doc and component page. Returns matching lines with their source slug — use get-doc or get-component-info to read the full page.',
				inputSchema: {
					query: z.string().min(2).describe('Case-insensitive text to search for'),
					limit: z.number().int().min(1).max(100).optional().describe('Max matches (default 30)')
				}
			},
			async ({ query, limit }) => {
				const needle = query.toLowerCase();
				const max = limit ?? 30;
				const hits: string[] = [];
				const failed: string[] = [];

				for (const slug of docSlugs) {
					if (hits.length >= max) break;
					const result = await readDocResult(slug);
					if (result.status !== 'found') {
						failed.push(slug);
						continue;
					}

					const lines = result.content.split('\n');
					for (let i = 0; i < lines.length && hits.length < max; i++) {
						if (lines[i]!.toLowerCase().includes(needle)) {
							hits.push(`${slug}:${i + 1}: ${lines[i]!.trim()}`);
						}
					}
				}

				const body = hits.length
					? `# ${hits.length} match${hits.length === 1 ? '' : 'es'} for "${query}"\n\n${hits.join('\n')}`
					: `No matches for "${query}". Use list-docs to see what is available.`;
				return failed.length
					? toolError(
							`${body}\n\nSearch incomplete: could not load ${failed.join(', ')}. Please retry.`
						)
					: text(body);
			}
		);

		server.registerTool(
			'craft-component',
			{
				description:
					'Get guidance for creating, improving, or fixing components using plain Bond state classes and the Kernel element seam',
				inputSchema: {
					action: z
						.enum(['create', 'improve', 'fix'])
						.optional()
						.describe('The action to perform (create, improve, or fix)')
				}
			},
			async ({ action }) => {
				const result = await readDocResult('crafting');
				if (result.status !== 'found')
					return toolError(
						result.status === 'failed'
							? 'Crafting documentation could not be loaded. Please retry.'
							: 'Crafting documentation not found'
					);

				return text(
					`# Component Crafting Guide${action ? ` (${action})` : ''}\n\n${result.content}`
				);
			}
		);

		// Prompts carry the authoring rules that are not in the docs.
		const IMPORT_RULES = `IMPORT RULES:
- Components come from the package root as named imports: import { Button, Dialog } from '@ixirjs/ui';
- Per-family subpaths are also supported: import { Button } from '@ixirjs/ui/components/button';
- NEVER use default imports.
- Component names are PascalCase (Button, Dialog); utilities are camelCase (clickOutside, portal).`;

		server.registerPrompt(
			'create-component',
			{
				description: 'Generate a new component using @ixirjs/ui',
				argsSchema: {
					componentType: z
						.string()
						.describe('Type of component to create (e.g. "form", "button", "dialog")'),
					features: z.string().optional().describe('Specific features or requirements')
				}
			},
			({ componentType, features }) => ({
				messages: [
					{
						role: 'user' as const,
						content: {
							type: 'text' as const,
							text: `Create a ${componentType || 'component'} using the @ixirjs/ui library with the following features: ${features || 'standard functionality'}

${IMPORT_RULES}

Follow these guidelines:
1. Svelte 5 runes ($state, $derived, $effect) — no legacy stores or reactive statements.
2. Proper TypeScript types; kebab-case file names.
3. For library authoring, use plain Bond state classes, capability functions, and Kernel.element; follow the crafting guide.
4. Include accessibility features (roles, ARIA relationships, keyboard support).
5. Add inline comments for non-obvious decisions only.

Call get-doc "crafting" and get-doc "composition" first if you have not already.
Provide complete, working code.`
						}
					}
				]
			})
		);

		server.registerPrompt(
			'fix-component',
			{
				description: 'Help fix issues with an existing component',
				argsSchema: {
					code: z.string().describe('The component code with issues'),
					issue: z.string().describe('Description of the issue')
				}
			},
			({ code, issue }) => ({
				messages: [
					{
						role: 'user' as const,
						content: {
							type: 'text' as const,
							text: `Fix the following component built on @ixirjs/ui.

Issue: ${issue || 'unknown issue'}

\`\`\`svelte
${code || ''}
\`\`\`

${IMPORT_RULES}

Diagnose the root cause before editing — use search-docs to check the documented behavior of any
@ixirjs/ui API involved. Provide the corrected code.`
						}
					}
				]
			})
		);

		server.registerPrompt(
			'improve-component',
			{
				description: 'Suggest improvements for a component',
				argsSchema: {
					code: z.string().describe('The component code to improve')
				}
			},
			({ code }) => ({
				messages: [
					{
						role: 'user' as const,
						content: {
							type: 'text' as const,
							text: `Improve the following component using @ixirjs/ui best practices:

\`\`\`svelte
${code || ''}
\`\`\`

Cover:
1. Correct imports (see get-doc "imports").
2. Better use of library features — presets and variants over hand-written classes.
3. Accessibility.
4. TypeScript type safety.
5. Anything the library already does that this code re-implements.`
						}
					}
				]
			})
		);
	},
	{},
	{
		basePath: '/api', // must match where [transport] is located
		maxDuration: 60,
		verboseLogs: true
	}
);

function toolError(body: string) {
	return { ...text(body), isError: true };
}
