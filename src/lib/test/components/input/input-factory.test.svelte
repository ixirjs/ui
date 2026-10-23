<script lang="ts">
	// A consumer `factory` receives the Bond's props as own, enumerable accessors.
	import { Input } from '$ixirjs/ui/components/input';
	import { InputBond, type InputStateProps } from '$ixirjs/ui/components/input/bond.svelte';

	let seen: InputStateProps | undefined;
	const factory = (props: InputStateProps) => {
		seen = props;
		return InputBond.create(props);
	};

	export const getSeen = () => seen!;
</script>

<Input.Root value="ada" {factory}>
	<Input.Control data-testid="control" />
</Input.Root>
