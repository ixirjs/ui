import type { RequestHandler } from './$types';
import { handler } from '../mcp.server';

const respond: RequestHandler = async ({ request }) => {
	try {
		return await handler(request);
	} catch (error) {
		console.error(`[MCP Error] ${request.method} handler error`, error);
		return new Response(
			JSON.stringify({
				error: 'Internal server error',
				message: error instanceof Error ? error.message : 'Unknown error'
			}),
			{ status: 500, headers: { 'Content-Type': 'application/json' } }
		);
	}
};

export const GET = respond;
export const POST = respond;
export const DELETE = respond;
