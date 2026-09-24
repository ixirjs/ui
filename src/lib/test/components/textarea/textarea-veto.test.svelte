<script lang="ts">
	import TextareaInput from '$ixirjs/ui/components/textarea/textarea-input.svelte';

	let value = $state('start');
	let calls = $state(0);
</script>

<TextareaInput
	bind:value
	data-testid="textarea"
	oninput={(event: Event) => event.preventDefault()}
	onvaluechange={() => calls++}
/>
<output data-testid="value">{value}</output>
<output data-testid="calls">{calls}</output>
