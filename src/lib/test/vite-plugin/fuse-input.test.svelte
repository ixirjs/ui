<script lang="ts">
	// Fusion's Input cases: a plain field, a bound one (`bind:value`, fused through the recipe's third
	// argument), a function binding, a disabled field with a class and type, a field holding another
	// control (rendered from the call site, reading the root's Bond from context), and a field
	// fusion refuses (`bind:this` on the root).
	import { Input } from '$ixirjs/ui/components/input';

	let { initial = 'ada' }: { initial?: string } = $props();
	// svelte-ignore state_referenced_locally
	let name = $state(initial);
	let shadow = $state('x');
	let ref: unknown = $state();
	export const getName = () => name;
	export const setName = (next: string) => (name = next);
	export const getShadow = () => shadow;
	export const getRef = () => ref;
</script>

<Input.Root>
	<Input.TextControl placeholder="Plain" />
</Input.Root>
<Input.Root class="bound">
	<Input.TextControl bind:value={name} placeholder="Name {name.length}" data-testid="bound" />
</Input.Root>
<Input.Root>
	<Input.TextControl
		bind:value={() => shadow, (next) => (shadow = next.toUpperCase())}
		data-testid="shadow"
	/>
</Input.Root>
<Input.Root>
	<Input.TextControl disabled type="search" class="wide" value="fixed" />
</Input.Root>
<Input.Root>
	<Input.NumberControl />
</Input.Root>
<Input.Root bind:this={ref}>
	<Input.TextControl placeholder="Refused" />
</Input.Root>
