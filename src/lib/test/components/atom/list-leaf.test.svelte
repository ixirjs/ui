<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	let { as = 'li', title = 'before' }: { as?: string; title?: string } = $props();
	const el = Kernel.element(() => ({ title }), { class: 'list-leaf', as: () => as });
	const leaf = Kernel.render(el);
</script>

{@render leaf(el, body, 'content')}

{#snippet body(value: unknown)}{String(value)}{/snippet}
