import { describe, expect, it, vi } from 'vitest';
import { createDocStore, readDocResponse } from './doc-store';

describe('document loading lifecycle', () => {
	it('shares pending and completed loads, including empty content', async () => {
		let finish!: (text: string) => void;
		const load = vi.fn(
			() =>
				new Promise<string>((resolve) => {
					finish = resolve;
				})
		);
		const read = createDocStore(new Map([['page', load]]), vi.fn());
		const first = read('page');
		const second = read('page');
		await Promise.resolve();
		expect(load).toHaveBeenCalledTimes(1);
		finish('');
		expect(await first).toEqual({ status: 'found', content: '' });
		expect(await second).toEqual(await read('page'));
		expect(load).toHaveBeenCalledTimes(1);
	});

	it('distinguishes missing and failed reads and retries failed attempts', async () => {
		const error = new Error('render failed');
		const load = vi
			.fn<() => Promise<string>>()
			.mockRejectedValueOnce(error)
			.mockResolvedValue('recovered');
		const report = vi.fn();
		const read = createDocStore(new Map([['page', load]]), report);
		expect(await read('unknown')).toEqual({ status: 'missing' });
		expect(await Promise.all([read('page'), read('page')])).toEqual([
			{ status: 'failed' },
			{ status: 'failed' }
		]);
		expect(report).toHaveBeenCalledExactlyOnceWith('page', error);
		expect(await read('page')).toEqual({ status: 'found', content: 'recovered' });
		expect(load).toHaveBeenCalledTimes(2);
	});

	it('catches synchronous loader failures too', async () => {
		const report = vi.fn();
		const read = createDocStore(
			new Map([
				[
					'page',
					() => {
						throw new Error('sync');
					}
				]
			]),
			report
		);
		expect(await read('page')).toEqual({ status: 'failed' });
		expect(report).toHaveBeenCalledOnce();
	});

	it('rejects unsuccessful route bodies', async () => {
		await expect(readDocResponse(new Response('error page', { status: 503 }))).rejects.toThrow(
			'HTTP 503'
		);
		await expect(readDocResponse(new Response('markdown'))).resolves.toBe('markdown');
	});
});
