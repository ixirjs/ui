import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import QRCode from './qr-code.svelte';

describe('QRCode — SSR', () => {
	it('renders a named image without loading the drawing library on the server', () => {
		const { body } = render(QRCode, { props: { value: 'https://example.com' } });
		expect(body).toMatch(/role="img"/);
		expect(body).toContain('aria-label="https://example.com"');
	});

	it('prefers an explicit label over the encoded value', () => {
		const { body } = render(QRCode, {
			props: { value: 'https://example.com', label: 'Site link' }
		});
		expect(body).toContain('aria-label="Site link"');
	});
});
