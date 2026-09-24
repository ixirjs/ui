export { Accordion, AccordionItem } from '$ixirjs/ui/components/accordion';
export type * from '$ixirjs/ui/components/accordion/types';
export type * from '$ixirjs/ui/components/accordion/item/types';

// The parts by name, beside the namespace. `<AccordionItem.Root>` is a member expression — a DYNAMIC
// component with a fragment boundary per part (`bench:vs-shadcn`, 2026-08-27). Use these where one
// part renders many times.
export {
	AccordionItemRoot,
	AccordionItemHeader,
	AccordionItemIndicator,
	AccordionItemBody
} from '$ixirjs/ui/components/accordion/item';
