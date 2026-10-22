<script lang="ts">
	import { treeBond, treeHeader } from './recipes.svelte';
	import type { TreeHeaderProps } from './types';

	let { children = undefined, ...restProps }: TreeHeaderProps = $props();
	const bond = treeBond('Header');
	const el = treeHeader(() => restProps, bond);
</script>

<div {...el.attrs}>{@render children?.({ tree: bond })}</div>
