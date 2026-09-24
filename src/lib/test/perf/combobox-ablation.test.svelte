<script lang="ts">
	// One COMBOBOX ITEM, priced the way `menu-ablation.test.svelte` prices a menu item. A separate
	// fixture so the menu row's bytes do not move. `Combobox.Item` used to mount `Select.Item` and
	// spread into it; it now renders its own element. Items sit under the root, not `Content`, because
	// `Content` portals and a portal renders nothing on the server.
	import { Combobox } from '$ixirjs/ui/components/combobox';

	let { n = 100 }: { n?: number } = $props();
</script>

<Combobox.Root open>
	<Combobox.Trigger>Search</Combobox.Trigger>
	{#each { length: n } as _, i (i)}
		<Combobox.Item value={String(i)}>Item {i}</Combobox.Item>
	{/each}
</Combobox.Root>
