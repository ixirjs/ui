<script lang="ts">
	import { Radio, RadioGroup } from '$ixirjs/ui/components/radio';

	let {
		value = undefined,
		name = undefined,
		dir = undefined,
		required = false
	}: { value?: string; name?: string; dir?: 'ltr' | 'rtl'; required?: boolean } = $props();

	// svelte-ignore state_referenced_locally
	let current = $state<string | undefined>(value);
</script>

<form data-testid="form" {dir}>
	<RadioGroup bind:value={current} {required} {...name ? { name } : {}}>
		<Radio value="a" aria-label="A" />
		<Radio value="b" aria-label="B" disabled />
		<Radio value="c" aria-label="C" />
		<Radio value="d" aria-label="D" />
	</RadioGroup>
</form>
<output data-testid="value">{current ?? ''}</output>
