<script lang="ts">
	import { Accordion, AccordionItem } from '$ixirjs/ui/components/accordion';
	import type { PresetLike } from '$ixirjs/ui/preset';

	// `motion` is untyped on the part (`PlainPartProps`); the probe still checks a raw `null` is honoured.
	let { indicator = undefined, motion = undefined }: { indicator?: PresetLike; motion?: null } =
		$props();
	const extra = $derived(motion === null ? ({ motion } as Record<string, unknown>) : {});
</script>

<Accordion collapsible>
	<AccordionItem.Root value="one" presets={indicator ? { indicator } : undefined}>
		<AccordionItem.Header>one <AccordionItem.Indicator {...extra} /></AccordionItem.Header>
		<AccordionItem.Body>panel</AccordionItem.Body>
	</AccordionItem.Root>
</Accordion>
