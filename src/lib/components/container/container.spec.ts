import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import Container from './container.svelte';

describe('Container', () => {
	it('joins its container-type and container-name declarations with one semicolon each', () => {
		const { body } = render(Container, { props: { type: 'inline-size', name: 'side' } });
		expect(body).toContain('style="container-type: inline-size; container-name: side;"');
	});
});
