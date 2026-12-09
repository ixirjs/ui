import { createMcpHandler } from 'mcp-handler';
import { z } from 'zod';
import { families } from '$docs/model';
import { presetRecordFor } from '$docs/preset-code';
import { loadExamples } from '$docs/utils/examples';
import { BUILT_IN_PRESET_KEYS, type BuiltInPresetName } from '$ixirjs/ui/preset/manifest';
import { componentSlugs, docSlugs, guideSlugs, readDocResult } from './docs';

// MCP server for @ixirjs/ui. Serves the docs site's own llms.txt content (see ./docs.ts)
// plus the authoring guidance that lives nowhere else — the prompts and craft-component.

const componentName = z
	.string()
	.min(1, 'Component name cannot be empty')
	.describe('Component slug, e.g. "dialog", "context-menu"');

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
				inputSchema: z.object({})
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
				inputSchema: z.object({
					slug: z
						.string()
						.min(1)
						.describe('Doc slug, e.g. "preset", "variants", "crafting", "vite-plugin"')
				})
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
				inputSchema: z.object({
					name: z.string().min(1, 'Component name cannot be empty')
				})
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
				inputSchema: z.object({
					query: z.string().min(2).describe('Case-insensitive text to search for'),
					limit: z.number().int().min(1).max(100).optional().describe('Max matches (default 30)')
				})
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
				inputSchema: z.object({
					action: z
						.enum(['create', 'improve', 'fix'])
						.optional()
						.describe('The action to perform (create, improve, or fix)')
				})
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

		// Structured counterparts of get-component-info, read from the same model the docs pages use.
		server.registerTool(
			'get-component-api',
			{
				description:
					"Get a component family's parts as JSON: each part's preset key and prop table, plus the default preset records the family owns.",
				inputSchema: z.object({ name: componentName })
			},
			({ name }) => {
				const family = families.get(name.toLowerCase().trim());
				if (!family) return unknownComponent(name);
				return text(
					JSON.stringify(
						{
							name: family.slug,
							title: family.meta.componentTitle,
							import: family.meta.importCode,
							parts: family.parts.map(({ name, presetKey, props }) => ({ name, presetKey, props })),
							preset: family.preset
						},
						null,
						2
					)
				);
			}
		);

		server.registerTool(
			'get-example',
			{
				description:
					'Get a component example\'s source, which imports only the published @ixirjs/ui specifiers. Omit "example" to list the component\'s examples with titles.',
				inputSchema: z.object({
					name: componentName,
					example: z
						.string()
						.optional()
						.describe('Example file from the listing, e.g. "basic" or "basic.svelte"')
				})
			},
			async ({ name, example }) => {
				const family = families.get(name.toLowerCase().trim());
				if (!family) return unknownComponent(name);
				if (!example) {
					return text(
						`# ${family.meta.componentTitle} examples\n\n` +
							(family.examples.length
								? family.examples
										.map(
											(e) => `- ${e.file}: ${e.title}${e.description ? ` — ${e.description}` : ''}`
										)
										.join('\n')
								: 'None. This component documents its usage inline; use get-component-info.')
					);
				}
				const file = example.endsWith('.svelte') ? example : `${example}.svelte`;
				if (!family.examples.some((e) => e.file === file)) {
					return toolError(
						`Example "${example}" not found for "${family.slug}". Available: ${family.examples.map((e) => e.file).join(', ') || 'none'}`
					);
				}
				const code = (await loadExamples(family.slug))(`./examples/${file}`).code;
				return text(`\`\`\`svelte\n${code}\n\`\`\``);
			}
		);

		server.registerTool(
			'get-preset',
			{
				description:
					'Get the shipped default preset record (classes, variants, defaults) for one preset key, e.g. "dialog.content".',
				inputSchema: z.object({
					key: z.string().min(1).describe('Preset key from get-component-api, e.g. "button"')
				})
			},
			({ key }) => {
				const wanted = key.trim() as BuiltInPresetName;
				if (!(BUILT_IN_PRESET_KEYS as readonly string[]).includes(wanted)) {
					return toolError(
						`Preset key "${key}" not found. Use get-component-api <name> to see a component's keys.`
					);
				}
				return text(JSON.stringify({ key: wanted, record: presetRecordFor(wanted) }, null, 2));
			}
		);

		// Prompts carry the authoring rules that are not in the docs.
		const IMPORT_RULES = `IMPORT RULES:
- Components come from the package root as named imports: import { Button, Dialog } from '@ixirjs/ui';
- Per-family subpaths are also supported: import { Button } from '@ixirjs/ui/components/button';
- NEVER use default imports.
- A part rendered many times (list item, grid cell, table row) is imported by name, not through its namespace: import { CardRoot } from '@ixirjs/ui/components/card' — <Card.Root> is a dynamic component and costs an extra fragment boundary per instance.
- Component names are PascalCase (Button, Dialog); utilities are camelCase (clickOutside, portal).
- The optional build-time plugin is import { ixir } from '@ixirjs/ui/vite', listed before sveltekit()/svelte() (see get-doc "vite-plugin").`;

		server.registerPrompt(
			'create-component',
			{
				description: 'Generate a new component using @ixirjs/ui',
				argsSchema: z.object({
					componentType: z
						.string()
						.describe('Type of component to create (e.g. "form", "button", "dialog")'),
					features: z.string().optional().describe('Specific features or requirements')
				})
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

Call get-doc "crafting" and get-doc "composition" first if you have not already. A family meant to be fused
by the ixir() Vite plugin keeps each part's Kernel.element config in recipes.ts and ships a fuse.json (get-doc "extending").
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
				argsSchema: z.object({
					code: z.string().describe('The component code with issues'),
					issue: z.string().describe('Description of the issue')
				})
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
				argsSchema: z.object({
					code: z.string().describe('The component code to improve')
				})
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
5. Anything the library already does that this code re-implements.
6. Namespaced parts (<Card.Title>) inside loops — import the part by name instead.
7. Call sites the ixir() Vite plugin cannot rewrite (spreads, directives, attachments, undeclared bind: or {@const} on a part) — see get-doc "vite-plugin".`
						}
					}
				]
			})
		);
	},
	{ verboseLogs: true }
);

function unknownComponent(name: string) {
	return toolError(`Component "${name}" not found. Available: ${componentSlugs.join(', ')}`);
}

function toolError(body: string) {
	return { ...text(body), isError: true };
}
