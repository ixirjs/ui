<script lang="ts">
	import { Root } from '$ixirjs/ui/components/root';
	import { Popover } from '$ixirjs/ui/components/popover';
	import { Portal } from '$ixirjs/ui/components/portal';
	import LegacyContract from '$ixirjs/ui/test/components/popover/legacy-portal-contract.test.svelte';
	let { legacy = false }: { legacy?: boolean } = $props();

	// Two registered portals; the popover's `portal` flips between them at runtime. The surface and
	// the floating boundary are one resolved bond (`PopupBond.portalBond`), so both move together
	// on re-render instead of each part re-resolving the raw target independently.
	let target = $state('first');

	export function flip(id: string) {
		target = id;
	}
</script>

<Root>
	<Portal.Outer id="first">
		<Portal.Inner class="first-sink" style="width: 1px; height: 1px;" />
	</Portal.Outer>
	<Portal.Outer id="second">
		<Portal.Inner
			class="second-sink"
			style="position: fixed; inset: 0; width: 100vw; height: 100vh;"
		/>
	</Portal.Outer>

	<Popover.Root open={true} portal={target}>
		<Popover.Trigger style="margin-left: 200px;">Open</Popover.Trigger>
		{@render (legacy ? legacyContent : content)()}
	</Popover.Root>
</Root>

{#snippet legacyContent()}
	<LegacyContract>{@render content()}</LegacyContract>
{/snippet}

{#snippet content()}
	<Popover.Content>Panel</Popover.Content>
{/snippet}
