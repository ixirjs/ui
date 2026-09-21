export type DocResult =
	| { status: 'found'; content: string }
	| { status: 'missing' }
	| { status: 'failed' };

/** One pending or successful load per slug. Failed attempts are evicted for retry. */
export function createDocStore(
	loaders: ReadonlyMap<string, () => Promise<string>>,
	onError: (slug: string, error: unknown) => void
) {
	const cache = new Map<string, Promise<DocResult>>();
	return function read(slug: string): Promise<DocResult> {
		const cached = cache.get(slug);
		if (cached) return cached;
		const load = loaders.get(slug);
		if (!load) return Promise.resolve({ status: 'missing' });
		const pending = Promise.resolve()
			.then(load)
			.then((content): DocResult => ({ status: 'found', content }))
			.catch((error): DocResult => {
				cache.delete(slug);
				onError(slug, error);
				return { status: 'failed' };
			});
		cache.set(slug, pending);
		return pending;
	};
}

/** An unsuccessful route body is never documentation, and must not enter the cache. */
export async function readDocResponse(response: Response): Promise<string> {
	if (!response.ok) throw new Error(`Documentation route returned HTTP ${response.status}`);
	return response.text();
}
