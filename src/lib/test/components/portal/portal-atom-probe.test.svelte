<script lang="ts" module>
	import {
		PortalBond,
		type PortalBondProps
	} from '$ixirjs/ui/components/portal/instance/bond.svelte';

	export let capturedBond: PortalBond | undefined;

	export function resetCapturedBond() {
		capturedBond = undefined;
	}
</script>

<script lang="ts">
	import { Portal, Portals, ActivePortal, PortalsBond } from '$ixirjs/ui/components/portal';

	let {
		id = 'probe',
		captureRegistry = undefined
	}: {
		id?: string;
		captureRegistry?: (registry: PortalsBond) => void;
	} = $props();

	function captureFactory(props: PortalBondProps): PortalBond {
		capturedBond = PortalBond.create(props);
		return capturedBond;
	}
</script>

<Portals
	id="root"
	factory={(props) => {
		const registry = PortalsBond.create(props);
		captureRegistry?.(registry);
		return registry;
	}}
>
	{#snippet children()}
		<Portal.Outer {id} factory={captureFactory}>
			<Portal.Inner />
		</Portal.Outer>
		<ActivePortal portal={id}><span data-active-portal={id}></span></ActivePortal>
	{/snippet}
</Portals>
