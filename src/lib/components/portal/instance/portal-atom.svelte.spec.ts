import { beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Probe, {
	capturedBond,
	resetCapturedBond
} from '$ixirjs/ui/test/components/portal/portal-atom-probe.test.svelte';
import { PortalBond } from './bond.svelte';
import type { PortalsBond } from '../registry/bond.svelte';

// The rendered parts announce themselves to the portal: Outer renders the portal id, Inner
// hands the portal its sink element and withdraws it on unmount.
describe('Portal rendered parts', () => {
	beforeEach(resetCapturedBond);

	it('keeps lookup, DOM identity and active target aligned through renames and teardown', async () => {
		let registry!: PortalsBond;
		const { rerender, unmount } = render(Probe, {
			captureRegistry: (value) => {
				registry = value;
			}
		});
		const bond = capturedBond;
		expect(registry.getPortal('probe')).toBe(bond);
		for (const id of ['renamed', 'again']) {
			await rerender({ id });
			expect(registry.getPortal('probe')).toBeUndefined();
			expect(registry.getPortal(id)).toBe(bond);
			expect(bond?.id).toBe(id);
			expect(document.getElementById(id)).not.toBeNull();
			expect(document.getElementById(`portal-inner-${id}`)).toBe(bond?.sinkElement);
			expect(document.querySelector(`[data-active-portal="${id}"]`)).not.toBeNull();
		}
		expect(registry.getPortal('renamed')).toBeUndefined();
		unmount();
		expect(registry.getPortal('again')).toBeUndefined();
	});

	it('binds the Inner element as the sink for the portal it rendered under', () => {
		const { unmount } = render(Probe);
		const portal = capturedBond;

		expect(portal).toBeDefined();
		expect(portal).toBeInstanceOf(PortalBond);

		const root = document.getElementById('probe');
		const inner = document.getElementById('portal-inner-probe');
		expect(root).not.toBeNull();
		expect(inner).not.toBeNull();
		expect(root?.contains(inner)).toBe(true);
		expect(portal?.boundaryElement).toBe(inner);

		unmount();

		expect(portal?.boundaryElement).toBeUndefined();
	});
});
