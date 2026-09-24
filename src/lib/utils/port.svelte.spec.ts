import { expect, it } from 'vitest';
import { port } from './port';

it('defaults only an omitted target to body and leaves explicit undefined untouched', () => {
	const parent = document.createElement('div');
	const node = document.createElement('div');
	parent.append(node);
	const inert = port(node, undefined);
	expect(node.parentElement).toBe(parent);
	inert();
	expect(node.parentElement).toBe(parent);

	const cleanup = port(node);
	expect(node.parentElement).toBe(document.body);
	cleanup();
	expect(node.parentElement).toBeNull();

	const remove = port(node, parent);
	expect(node.parentElement).toBe(parent);
	remove();
	expect(node.parentElement).toBeNull();
});
