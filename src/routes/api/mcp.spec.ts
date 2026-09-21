import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DocResult } from './doc-store';

const source = vi.hoisted(() => ({ read: vi.fn<(slug: string) => Promise<DocResult>>() }));
vi.mock('./docs', () => ({
	docSlugs: ['components/button', 'crafting', 'preset'],
	componentSlugs: ['button'],
	guideSlugs: ['crafting', 'preset'],
	readDocResult: source.read
}));

import { handler } from './mcp.server';

async function rpc(method: string, params: Record<string, unknown> = {}) {
	const response = await handler(
		new Request('http://localhost/api/mcp', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				Accept: 'application/json, text/event-stream'
			},
			body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params })
		})
	);
	expect(response.status).toBe(200);
	const body = await response.text();
	const data = response.headers.get('content-type')?.includes('text/event-stream')
		? body
				.split('\n')
				.find((line) => line.startsWith('data: '))!
				.slice(6)
		: body;
	return JSON.parse(data);
}

async function call(name: string, args: Record<string, unknown> = {}) {
	return (await rpc('tools/call', { name, arguments: args })).result;
}

beforeEach(() => {
	source.read
		.mockReset()
		.mockImplementation(async (slug) =>
			['components/button', 'crafting', 'preset'].includes(slug)
				? { status: 'found', content: `# ${slug}\nUse presets\nMore PRESETS` }
				: { status: 'missing' }
		);
});

describe('MCP HTTP contract', () => {
	it('initializes and discovers five tools and three prompts', async () => {
		const init = await rpc('initialize', {
			protocolVersion: '2025-03-26',
			capabilities: {},
			clientInfo: { name: 'test', version: '1' }
		});
		expect(init.result.capabilities).toHaveProperty('tools');
		const tools = (await rpc('tools/list')).result.tools;
		expect(tools.map((tool: { name: string }) => tool.name)).toEqual([
			'list-docs',
			'get-doc',
			'get-component-info',
			'search-docs',
			'craft-component'
		]);
		expect(
			tools.find((tool: { name: string }) => tool.name === 'search-docs').inputSchema.properties
				.limit.maximum
		).toBe(100);
		expect(
			(await rpc('prompts/list')).result.prompts.map((prompt: { name: string }) => prompt.name)
		).toEqual(['create-component', 'fix-component', 'improve-component']);
	});

	it('lists and reads docs with existing normalization and text format', async () => {
		expect((await call('list-docs')).content[0].text).toContain('## Components (1)\n\n- button');
		expect(await call('get-doc', { slug: ' PRESET ' })).toEqual({
			content: [{ type: 'text', text: '# preset\nUse presets\nMore PRESETS' }]
		});
		expect((await call('get-component-info', { name: ' Button ' })).content[0].text).toContain(
			'# components/button'
		);
	});

	it('distinguishes missing, invalid and failed documents', async () => {
		expect(await call('get-doc', { slug: 'absent' })).toMatchObject({
			isError: true,
			content: [{ text: expect.stringContaining('not found') }]
		});
		expect(await call('get-component-info', { name: '../button' })).toMatchObject({
			isError: true
		});
		source.read.mockResolvedValue({ status: 'failed' });
		for (const [name, args] of [
			['get-doc', { slug: 'preset' }],
			['get-component-info', { name: 'button' }],
			['craft-component', {}]
		] as const) {
			expect(await call(name, args)).toMatchObject({
				isError: true,
				content: [{ text: expect.stringContaining('could not be loaded') }]
			});
		}
	});

	it('preserves literal search ordering, source lines and limits', async () => {
		expect((await call('search-docs', { query: 'PRESETS', limit: 2 })).content[0].text).toBe(
			'# 2 matches for "PRESETS"\n\ncomponents/button:2: Use presets\ncomponents/button:3: More PRESETS'
		);
		expect((await call('search-docs', { query: 'absent' })).content[0].text).toContain(
			'No matches'
		);
		source.read.mockResolvedValue({
			status: 'found',
			content: Array(120).fill('match').join('\n')
		});
		expect((await call('search-docs', { query: 'match' })).content[0].text).toContain(
			'# 30 matches'
		);
		expect((await call('search-docs', { query: 'match', limit: 100 })).content[0].text).toContain(
			'# 100 matches'
		);
		expect(await call('search-docs', { query: 'match', limit: 101 })).toMatchObject({
			isError: true
		});
	});

	it('retains successful matches while identifying incomplete searches', async () => {
		source.read.mockResolvedValueOnce({ status: 'failed' });
		const result = await call('search-docs', { query: 'presets' });
		expect(result.isError).toBe(true);
		expect(result.content[0].text).toContain('crafting:2: Use presets');
		expect(result.content[0].text).toContain('Search incomplete: could not load components/button');
	});

	it('supports every crafting action and all prompt arguments', async () => {
		for (const action of [undefined, 'create', 'improve', 'fix']) {
			expect((await call('craft-component', action ? { action } : {})).content[0].text).toContain(
				`# Component Crafting Guide${action ? ` (${action})` : ''}\n\n# crafting`
			);
		}
		for (const [name, args, expected] of [
			[
				'create-component',
				{ componentType: 'dialog', features: 'keyboard navigation' },
				'Kernel.element'
			],
			['fix-component', { code: '<Button />', issue: 'focus' }, 'Issue: focus'],
			['improve-component', { code: '<Button />' }, '<Button />']
		] as const) {
			expect(
				(await rpc('prompts/get', { name, arguments: args })).result.messages[0].content.text
			).toContain(expected);
		}
	});
});
