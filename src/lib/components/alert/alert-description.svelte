<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { AlertContext } from './bond.svelte';
	import type { AlertDescriptionProps } from './types';

	const props: AlertDescriptionProps = $props();
	const alert = AlertContext.getOptional();
	// Written at init so the server names it too; cleared on teardown so the root stops naming a
	// description that is gone.
	if (alert) {
		alert.hasDescription = true;
		$effect(() => () => {
			alert.hasDescription = false;
		});
	}
	const el = Kernel.element(() => props, {
		preset: 'alert.description',
		class: 'alert-description border-border mt-1 text-sm leading-relaxed',
		state: alert,
		layer: () => alert?.props.presets?.description,
		as: () => props.as ?? 'p',
		base: () => props.base,
		attrs: () => (alert ? { id: alert.descriptionId } : {})
	});
	const leaf = Kernel.render(el);
</script>

{@render leaf(el, props.children, { alert: alert! })}
