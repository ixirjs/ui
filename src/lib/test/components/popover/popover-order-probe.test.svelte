<script lang="ts">
	import { Root } from '$ixirjs/ui/components/root';
	import { Popover } from '$ixirjs/ui/components/popover';
	import { PortalContext } from '$ixirjs/ui/components/portal';

	// Register the sticky header's z against the ambient portal bond — the same scope `ZLayer.anchor`
	// used to read, now through the unified `PortalBond.anchor`. The header and the popover surface
	// resolve to the same root portal, so ordering still resolves below the anchor.
	function legacyAnchor(name: string, value: number) {
		return (_node: HTMLElement) => PortalContext.getOptional()?.anchor(name, () => value);
	}
</script>

<Root>
	<div {@attach legacyAnchor('sticky-header', 5)}>Header</div>
	<Popover.Root open={true}>
		<Popover.Trigger>Open</Popover.Trigger>
		<Popover.Content order={{ below: 'sticky-header' }}>Panel</Popover.Content>
	</Popover.Root>
</Root>
