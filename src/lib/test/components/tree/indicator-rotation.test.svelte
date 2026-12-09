<script lang="ts">
	import { Tree } from '$ixirjs/ui/components/tree';
	import type { PresetLike } from '$ixirjs/ui/preset';

	// `motion` is untyped on the part; the probe still checks a raw `null` is honoured.
	let { indicator = undefined, motion = undefined }: { indicator?: PresetLike; motion?: null } =
		$props();
	const extra = $derived(motion === null ? ({ motion } as Record<string, unknown>) : {});
</script>

<Tree.Root presets={indicator ? { indicator } : undefined}>
	<Tree.Header>
		<Tree.Indicator data-testid="indicator" {...extra}>▸</Tree.Indicator>
		Node
	</Tree.Header>
	<Tree.Body>Body</Tree.Body>
</Tree.Root>
