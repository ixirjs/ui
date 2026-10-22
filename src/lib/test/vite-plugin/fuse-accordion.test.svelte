<script lang="ts">
	// Fusion's AccordionItem cases: a default indicator (the fallback snippet), a consumer one,
	// closed and open bodies (the gate), a retagged root (`as`), a disabled item, a component in a
	// body (a call-site snippet that reads the item context), and an item fusion refuses.
	import { Accordion, AccordionItem } from '$ixirjs/ui/components/accordion';
	import { Button } from '$ixirjs/ui/components/button';

	let { values = ['b'] }: { values?: string[] } = $props();
	const items = ['a', 'b', 'c'];
	let ref: unknown = $state();
	export const getRef = () => ref;
</script>

<Accordion multiple {values}>
	{#each items as item, i (item)}
		<AccordionItem.Root value={item} disabled={i === 2} class="item-{item}">
			<AccordionItem.Header>Section {item}<AccordionItem.Indicator /></AccordionItem.Header>
			<AccordionItem.Body>Body <b>{item}</b> <Button>go</Button></AccordionItem.Body>
		</AccordionItem.Root>
	{/each}
	<AccordionItem.Root value="li" as="li">
		<AccordionItem.Header>
			Retagged
			<AccordionItem.Indicator><span>+</span></AccordionItem.Indicator>
		</AccordionItem.Header>
		<AccordionItem.Body>Open {values.length}</AccordionItem.Body>
	</AccordionItem.Root>
	<AccordionItem.Root value="ref" bind:this={ref}>
		<AccordionItem.Header>Refused</AccordionItem.Header>
	</AccordionItem.Root>
</Accordion>
