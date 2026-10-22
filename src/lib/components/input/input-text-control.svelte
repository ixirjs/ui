<script lang="ts">
	import { inputTextControl } from './recipes.svelte';
	import type { InputTextControlProps } from './types';

	let { value = $bindable(''), ...props }: InputTextControlProps = $props();

	// `value` is an attribute, not a binding: the recipe's input handler is the sole writer.
	const el = inputTextControl(() => props, undefined, {
		value: [() => value, (next) => (value = next)]
	});
</script>

<input {...el.attrs} />
