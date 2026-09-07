<script lang="ts">
	import { Section, CodeBlock, DocCallout } from '$docs/components';

	import bondCode from '../migration/examples/tiles.svelte.ts?raw';
	import rootCode from '../migration/examples/tiles-root.svelte?raw';
	import partCode from '../migration/examples/tiles-trigger.svelte?raw';

	// Canonical popup authoring: no constructor injection.
	const extendCode = `import { PopupBond, isSelectBond } from '@ixirjs/ui/experimental';
import type { SelectBond } from '@ixirjs/ui/components/select';

// In a component root: live props, canonical state, root-owned disposal.
const bond: SelectBond = PopupBond.mount('select', liveProps);
bond.select(['alpha']);

// Family names are interfaces, not subclass constructors.
if (isSelectBond(contextValue)) contextValue.select(['beta']);`;

	// ── Reuse the parent family's parts ────────────────────────────────────────
	// Shape verified against src/lib/components/popover-dialog/popover-dialog-root.svelte.
	const reuseCode = `// One instance, shared under BOTH keys, so each family's own parts resolve it.
const bond = PopoverDialogContext.share(PopupBond.mount('popover-dialog', bondProps));
// Internal bridge: the borrowed parts read only the shared overlay contract.
DialogContext.share(bond as unknown as DialogBond);
PopoverContext.share(bond as unknown as PopoverBond);
OverlayContext.share(bond);`;

	const reuseMarkup = `<!-- The parts you didn't write still work: they read the context key their
     own family publishes, and your root published your bond under it. -->
<PopoverDialog.Root bind:open>
  <Popover.Trigger>Open</Popover.Trigger>
  <PopoverDialog.Dialog>
    <Dialog.Header>Title</Dialog.Header>
    <Dialog.Body>…</Dialog.Body>
  </PopoverDialog.Dialog>
</PopoverDialog.Root>`;

	// ── Reuse the behaviour models ─────────────────────────────────────────────
	// Verified against src/lib/components/select/bond.svelte.ts and
	// src/lib/components/collapsible/bond.svelte.ts.
	const modelsCode = `import { createRovingFocus, createSelection } from '@ixirjs/ui/shared';

// "What's committed" — the model owns the set algebra; storage stays yours.
// In a .svelte.ts module or component script; this example owns its storage.
let values = $state<string[]>([]);
const selection = createSelection<string>({
  get: () => values,
  set: (next) => { values = next; },
  mode: () => 'multiple',
  indexed: true
});

// "Which item is highlighted" — the item list and id→item resolution are injected.
#roving = createRovingFocus({
  ids: () => [...this.items.keys()],
  item: (id) => this.items.get(id)
});`;

	// ── Type your own props (variant, size, …) ─────────────────────────────────
	const augmentInterfaceCode = `// A preset is swappable, so the library cannot know which values yours defines.
// You declare them — and get autocomplete plus a compile error on a bad value.
declare module '@ixirjs/ui/components/button' {
  interface ButtonProps {
    variant?: 'primary' | 'destructive' | 'app-brand';
    size?: 'sm' | 'md' | 'lg';
  }
}

<Button variant="app-brand" />   // ✅
<Button variant="app-brnad" />   // ❌ Type '"app-brnad"' is not assignable`;

	const augmentAliasCode = `// Some families declare their props as a type alias, which TypeScript cannot merge.
// Those expose an \`*ExtendProps\` interface instead — augment that.
declare module '@ixirjs/ui/components/tree' {
  interface TreeRootExtendProps {
    variant?: 'compact' | 'comfortable';
  }
}`;
</script>

<svelte:head>
	<title>Extending & Authoring — IXIR UI</title>
	<meta
		name="description"
		content="Extend a component family, reuse its parts, and author a new one with a plain state class and Kernel.element."
	/>
</svelte:head>

<div class="animate-page-in mb-9">
	<p class="text-muted-foreground m-0 mb-2.5 font-mono text-[11px] tracking-[0.05em] uppercase">
		Guide · how-to
	</p>
	<h1 class="font-display text-foreground m-0 mb-3 text-[32px] font-bold tracking-[-0.025em]">
		Extending &amp; authoring.
	</h1>
	<p class="text-muted-foreground m-0 mb-6 max-w-[640px] text-[17px] leading-[1.65]">
		A component family combines shared state with one Svelte component per part. Popup families
		share <code>PopupBond</code>; authoring a new family uses a state class and
		<code>Kernel.element</code> calls.
	</p>
</div>

<Section.Root>
	<Section.Header>
		<Section.Title>Three moves</Section.Title>
		<Section.Subtitle>Reach for the smallest one that fits.</Section.Subtitle>
	</Section.Header>

	<ul class="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
		<li>
			<strong>Compose</strong> — rearrange the parts, restyle with
			<code class="bg-muted text-foreground rounded px-1.5 py-0.5 text-xs">preset</code>/<code
				class="bg-muted text-foreground rounded px-1.5 py-0.5 text-xs">base</code
			>. No new class needed.
		</li>
		<li>
			<strong>Compose behavior</strong> — combine capabilities with a canonical popup profile; popup roots
			do not accept custom factories.
		</li>
		<li>
			<strong>Author</strong> — a new plain state class, one context key, one part component per slot.
		</li>
	</ul>

	<DocCallout variant="info" title="One seam">
		Every part in the library renders through
		<code class="bg-muted text-foreground rounded px-1 py-0.5 text-xs">Kernel.element</code>,
		exported from
		<code class="bg-muted text-foreground rounded px-1 py-0.5 text-xs">@ixirjs/ui/shared</code>. The
		canonical popup runtime and other families’ concrete Bond classes come from
		<code class="bg-muted text-foreground rounded px-1 py-0.5 text-xs">@ixirjs/ui/experimental</code
		>
		with experimental implementation APIs. The adopted consumer API is additive-first, with no scheduled
		removals; experimental constructors do not make stable props or snippet state experimental.
	</DocCallout>
</Section.Root>

<Section.Root>
	<Section.Header>
		<Section.Title>Compose popup behavior</Section.Title>
		<Section.Subtitle>
			Select a profile and supply live props. Family names describe interfaces; one runtime owns the
			behavior.
		</Section.Subtitle>
	</Section.Header>

	<div class="overflow-hidden rounded-lg">
		<CodeBlock lang="typescript" code={extendCode} />
	</div>

	<DocCallout variant="info" title="Canonical popup families">
		Popover, DropdownMenu, Select, Combobox, Tooltip, ContextMenu, DatePicker and PopoverDialog use
		one <code>PopupBond</code> implementation and one collection-item runtime. Their legacy constructors
		and custom factory props are removed; use props, presets and capabilities.
	</DocCallout>
</Section.Root>

<Section.Root>
	<Section.Header>
		<Section.Title>Reuse the parts you didn't write</Section.Title>
		<Section.Subtitle>
			A part resolves its family's context key. Share one instance under several keys and both
			families' parts bind to it.
		</Section.Subtitle>
	</Section.Header>

	<div class="overflow-hidden rounded-lg">
		<CodeBlock lang="typescript" code={reuseCode} />
	</div>

	<div>
		<p class="text-foreground mt-6 mb-3 text-sm">
			<code class="bg-muted text-foreground rounded px-1.5 py-0.5 text-xs">PopoverDialog</code> is exactly
			this: one PopupBond instance using the popover-dialog profile, shared under the popover's, the dialog's
			and the overlay's keys. Its part tree is mostly re-exports.
		</p>
		<div class="overflow-hidden rounded-lg">
			<CodeBlock lang="svelte" code={reuseMarkup} />
		</div>
	</div>
</Section.Root>

<Section.Root>
	<Section.Header>
		<Section.Title>Author a family from scratch</Section.Title>
		<Section.Subtitle>
			The runnable Bond, root and trigger from the migration guide. Add prop types and public
			exports for a complete family.
		</Section.Subtitle>
	</Section.Header>

	<div class="space-y-6">
		<div>
			<p class="text-foreground mb-2 text-sm font-semibold">bond.svelte.ts</p>
			<div class="overflow-hidden rounded-lg">
				<CodeBlock lang="typescript" code={bondCode} />
			</div>
		</div>
		<div>
			<p class="text-foreground mb-2 text-sm font-semibold">tiles-root.svelte</p>
			<div class="overflow-hidden rounded-lg">
				<CodeBlock lang="svelte" code={rootCode} />
			</div>
		</div>
		<div>
			<p class="text-foreground mb-2 text-sm font-semibold">tiles-trigger.svelte</p>
			<div class="overflow-hidden rounded-lg">
				<CodeBlock lang="svelte" code={partCode} />
			</div>
		</div>
	</div>

	<DocCallout variant="warning" title="ARIA is written where the element is">
		There is no role protocol projecting attributes onto your part. Whatever the element needs —
		<code class="bg-muted text-foreground rounded px-1 py-0.5 text-xs">role</code>,
		<code class="bg-muted text-foreground rounded px-1 py-0.5 text-xs">aria-selected</code>,
		<code class="bg-muted text-foreground rounded px-1 py-0.5 text-xs">data-state</code>, the tab
		stop — goes in that part's
		<code class="bg-muted text-foreground rounded px-1 py-0.5 text-xs">attrs</code> thunk, which is read
		inside the Kernel's tracked boundary so state reads stay reactive.
	</DocCallout>
</Section.Root>

<Section.Root>
	<Section.Header>
		<Section.Title>Reuse the behaviour models</Section.Title>
		<Section.Subtitle>
			Selection, disclosure, roving focus, typeahead, validation, pagination — ordinary functions
			from
			<code class="bg-muted text-foreground rounded px-1.5 py-0.5 text-xs">@ixirjs/ui/shared</code>.
		</Section.Subtitle>
	</Section.Header>

	<div class="overflow-hidden rounded-lg">
		<CodeBlock lang="typescript" code={modelsCode} />
	</div>

	<DocCallout variant="info" title="Models own logic, not the DOM">
		A model is a field on your Bond; it owns the algebra and nothing about rendering. The attributes
		its state implies are yours to write in the part that renders the element.
	</DocCallout>
</Section.Root>

<Section.Root>
	<Section.Header>
		<Section.Title>Type your own props</Section.Title>
		<Section.Subtitle>
			Preset-driven props like
			<code class="bg-muted text-foreground rounded px-1.5 py-0.5 text-xs">variant</code> and
			<code class="bg-muted text-foreground rounded px-1.5 py-0.5 text-xs">size</code> are yours to declare.
			Because a preset is swappable, only your application knows which values it defines — so the library
			ships the seam, not the union.
		</Section.Subtitle>
	</Section.Header>

	<div class="overflow-hidden rounded-lg">
		<CodeBlock lang="typescript" code={augmentInterfaceCode} />
	</div>

	<div class="overflow-hidden rounded-lg">
		<CodeBlock lang="typescript" code={augmentAliasCode} />
	</div>

	<DocCallout variant="warning" title="Declare the values you use">
		Until you augment, a variant is accepted but unchecked. A misspelt <em>value</em> —
		<code class="bg-muted text-foreground rounded px-1 py-0.5 text-xs">variant="destrucive"</code> — silently
		renders with no variant classes at all. Declaring the union turns that into a compile error.
	</DocCallout>
</Section.Root>

<Section.Root class="mb-0">
	<Section.Header>
		<Section.Title>Coming from the old authoring API?</Section.Title>
		<Section.Subtitle>
			<code class="bg-muted text-foreground rounded px-1.5 py-0.5 text-xs">defineBond</code>,
			<code class="bg-muted text-foreground rounded px-1.5 py-0.5 text-xs">useRoot</code>,
			<code class="bg-muted text-foreground rounded px-1.5 py-0.5 text-xs">definePart</code> and the
			<code class="bg-muted text-foreground rounded px-1.5 py-0.5 text-xs">Bond</code>/<code
				class="bg-muted text-foreground rounded px-1.5 py-0.5 text-xs">Atom</code
			> classes were removed on 2026-08-27.
		</Section.Subtitle>
	</Section.Header>

	<DocCallout variant="warning" title="Read the migration guide">
		The <a class="underline" href="/docs/migration">migration guide</a> lists every removed export and
		the shape that replaces it.
	</DocCallout>
</Section.Root>
