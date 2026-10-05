<script lang="ts">
	import { Checkbox } from '$ixirjs/ui/components/checkbox';

	let group = $state<string[]>(['b']);
</script>

<Checkbox id="a" value="a" bind:group />
<Checkbox id="b" value="b" bind:group />
<output data-testid="checkbox-group">{group.join(',')}</output>
