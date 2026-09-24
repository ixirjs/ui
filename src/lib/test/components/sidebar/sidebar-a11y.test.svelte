<script lang="ts">
	import SidebarRoot from '$ixirjs/ui/components/sidebar/sidebar-root.svelte';
	import SidebarContent from '$ixirjs/ui/components/sidebar/sidebar-content.svelte';
	import { toggleSidebar } from '$ixirjs/ui/components/sidebar/attachments.svelte';
	import { animateSidebarContent } from '$ixirjs/ui/components/sidebar/motion.svelte';

	let {
		open = false,
		collapse = 'default'
	}: { open?: boolean; collapse?: 'default' | 'zero' | 'rail' } = $props();
</script>

<SidebarRoot {open}>
	{#snippet children()}
		<button data-testid="sidebar-toggle" {@attach toggleSidebar()}>Toggle</button>
		{@render (collapse === 'default' ? plain : custom)()}
	{/snippet}
</SidebarRoot>

{#snippet plain()}
	<SidebarContent data-testid="sidebar-content"><a href="#x">Link</a></SidebarContent>
{/snippet}

{#snippet custom()}
	{@const size = collapse === 'rail' ? '48px' : '0px'}
	<SidebarContent
		data-testid="sidebar-content"
		animate={animateSidebarContent({ '0': size, '1': '200px', duration: 0.05 })}
		initial={animateSidebarContent({ '0': size, '1': '200px', duration: 0 })}
	>
		<a href="#x">Link</a>
	</SidebarContent>
{/snippet}
