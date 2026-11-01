import { describe, expect, it, vi } from 'vitest';
import { mergePresetProps } from '$ixirjs/ui/kernel/resolve/presentation-props';

describe('mergePresetProps', () => {
	it('strips the defaults layer from ordinary component rest props', () => {
		const props = mergePresetProps(undefined, 'test.root' as never, {
			defaults: { animate: vi.fn() },
			'data-kept': 'yes'
		});
		expect(props).not.toHaveProperty('defaults');
		expect(props['data-kept']).toBe('yes');
		expect(props.preset).toBe('test.root');
	});
});
