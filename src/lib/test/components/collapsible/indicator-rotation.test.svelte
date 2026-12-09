<script lang="ts">
	import { Collapsible } from '$ixirjs/ui/components/collapsible';
	import type { PresetLike } from '$ixirjs/ui/preset';

	// `motion` is untyped on the part; the probe still checks a raw `null` is honoured.
	let { indicator = undefined, motion = undefined }: { indicator?: PresetLike; motion?: null } =
		$props();
	const extra = $derived(motion === null ? ({ motion } as Record<string, unknown>) : {});
</script>

<Collapsible.Root presets={indicator ? { indicator } : undefined}>
	<Collapsible.Header>Header <Collapsible.Indicator {...extra} /></Collapsible.Header>
	<Collapsible.Body>Body</Collapsible.Body>
</Collapsible.Root>
