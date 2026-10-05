<script lang="ts">
	import { onDestroy, type Snippet } from 'svelte';
	import { createAttachmentKey } from 'svelte/attachments';
	// Imported directly: `<Stack.Item>` is a member expression, i.e. a dynamic component with its
	// own fragment boundary, and this renders once per tab.
	import { StackItem } from '$ixirjs/ui/components/stack';
	import { TabsContext } from '$ixirjs/ui/components/tabs/bond.svelte';
	import { TabContext } from './bond.svelte';
	import type { TabBodyProps } from '$ixirjs/ui/components/tabs/types';

	let { class: klass = '', preset = undefined, children, ...restProps }: TabBodyProps = $props();
	const tabBond = TabContext.getOrThrow('<Tab.Body /> must be used within a <Tab.Root />');
	const tabsBond = TabsContext.get();
	const value = $derived(tabBond.props.value);
	// Gated here rather than handed in by `Tabs.Content`: that spread read the selected value for
	// every panel, so a switch re-rendered all n; this flips for the two panels that changed.
	const active = $derived(tabBond.isActive);

	// The rendered panel hands the header its id (a consumer id wins on the element and is
	// followed) for as long as `Tabs.Content` renders it.
	const panelKey = createAttachmentKey();
	const panel = (node: HTMLElement) => {
		tabBond.panelId = node.id;
		return () => (tabBond.panelId = undefined);
	};

	// Register synchronously, like TabRoot's `bond.mount()`, so `Tabs.Content` has this tab's
	// content during SSR too — `$effect.pre` never runs server-side, so registering only inside
	// it left every panel's body empty until hydration (`value` is this instance's keyed identity
	// and never changes post-mount, so a one-time registration is exactly as live as the effect
	// version was).
	// `onDestroy` over a teardown-only `$effect.pre`: no per-tab effect signal for a value that
	// never changes after init — just a client-only teardown callback (see datagrid-row).
	// svelte-ignore state_referenced_locally
	if (value && tabsBond) {
		const id = value;
		tabsBond.registerTabContent(id, { render: body, props: { children } });
		onDestroy(() => tabsBond.unregisterTabContent(id));
	}
</script>

<!-- Content is teleported to Tabs.Content; nothing rendered here. -->

{#snippet body({
	children = undefined,
	selected = undefined,
	class: contentClass = undefined,
	...props
}: {
	children?: Snippet<[Record<string, unknown>]>;
	selected?: boolean | undefined;
	class?: string;
	[key: string]: unknown;
} = {})}
	<!-- `selected` is still honoured when a caller passes it; otherwise the gated `active`. -->
	{@const on = selected ?? active}
	<StackItem
		class={[
			'tab-body pointer-events-none flex h-auto w-full min-w-full flex-1 flex-col',
			on && 'pointer-events-auto',
			klass,
			contentClass
		]}
		{value}
		preset={preset ?? 'tab.body'}
		inert={on ? undefined : true}
		id={tabBond.bodyId}
		role="tabpanel"
		aria-labelledby={tabBond.headerId}
		hidden={on ? undefined : true}
		tabindex={on ? 0 : -1}
		data-active={active}
		{...restProps}
		{...props}
		{...{ [panelKey]: panel }}
	>
		{@render (on ? children : undefined)?.({
			tab: tabBond,
			...(tabsBond ? { tabs: tabsBond } : {})
		})}
	</StackItem>
{/snippet}
