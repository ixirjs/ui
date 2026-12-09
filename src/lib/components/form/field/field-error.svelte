<script lang="ts">
	import { defaultMessage } from './error-fallback.svelte';
	import { fieldError } from './recipes.svelte';
	import type { FieldErrorProps } from '$ixirjs/ui/components/form/types';

	let {
		as = 'p',
		base = undefined,
		children = undefined,
		...restProps
	}: FieldErrorProps = $props();
	const { el, leaf, args, open } = fieldError(
		() => restProps,
		undefined,
		() => ({ as, base })
	);
</script>

{@render (open() ? error : undefined)?.()}

{#snippet error()}
	{@render leaf(el, children ?? defaultMessage, args)}
{/snippet}
