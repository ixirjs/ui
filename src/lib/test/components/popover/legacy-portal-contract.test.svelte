<script lang="ts">
	import type { Snippet } from 'svelte';
	import { PopoverContext } from '$ixirjs/ui/components/popover/bond.svelte';
	let { children }: { children: Snippet } = $props();
	const bond = PopoverContext.getOrThrow('Popover root required');
	// Model an older structural implementation that exposes props.portal but not portalBond.
	PopoverContext.share(
		new Proxy(bond, {
			has(target, key) {
				return key !== 'portalBond' && key in target;
			},
			get(target, key) {
				if (key === 'portalBond') return undefined;
				const value = Reflect.get(target, key, target);
				return typeof value === 'function' ? value.bind(target) : value;
			}
		})
	);
</script>

{@render children()}
