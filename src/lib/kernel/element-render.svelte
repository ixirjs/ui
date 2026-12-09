<script module lang="ts">
	import type { Component, Snippet } from 'svelte';
	import HtmlElement from '$ixirjs/ui/kernel/element/html-element.svelte';
	import { componentBase, resolveRendererProps, type RenderTarget } from './render/render-target';
	import {
		divBranch,
		headingBranch,
		buttonBranch,
		dynamicBranch,
		divLocal,
		dynamicLocal,
		divGlobal,
		dynamicGlobal,
		type ElementBody,
		type ElementBranch
	} from './render/element-branches.svelte';
	import type { RenderMode } from './render/render-mode';
	import type { KernelElement } from './kernel.svelte';
	import RendererAdapter from './renderer.svelte';

	const HTML_ELEMENT_TARGET = componentBase(HtmlElement as never);

	/**
	 * Mode → leaf, owned once.
	 *
	 * This mapping used to exist twice: as a lookup table in `kernel/index.svelte.ts` and as a
	 * ternary chain here. Two spellings of one seven-way fact, and they had already drifted — the
	 * table shipped under a misspelled name. Both callers now read this.
	 *
	 * Declared after the branch snippets it names? No: snippet declarations are hoisted to module
	 * scope by the compiler, but the table is built at module evaluation, so it is written here and
	 * populated lazily on first dispatch, which is also the first moment either caller can need it.
	 */
	let branchByMode: Record<RenderMode, ElementBranch> | undefined;

	export function branchForMode(mode: RenderMode): ElementBranch {
		branchByMode ??= {
			div: divBranch,
			heading: headingBranch,
			button: buttonBranch,
			dynamic: dynamicBranch,
			divLocal,
			dynamicLocal,
			divGlobal,
			dynamicGlobal,
			element: elementBranch as ElementBranch,
			renderer: componentBranch as ElementBranch
		};
		return branchByMode[mode]!;
	}

	// Keep optional caller arguments without emitting optional snippet parameter syntax.
	type KernelBranch = Snippet<[el: KernelElement, body?: ElementBody, arg?: unknown]>;
	const elementBranch: KernelBranch = elementBranchLeaf;
	const componentBranch: KernelBranch = componentBranchLeaf;
	export const listBranch: KernelBranch = listBranchLeaf;
	// A void tag (`<Divider as="hr">`) takes no children: a `svelte:element` with a children block
	// warns `dynamic_void_element_content` for a void tag even when the block renders nothing.
	type TagView = KernelElement & { tag(): string };
	export const voidBranch: Snippet<[el: TagView, body?: ElementBody, arg?: unknown]> =
		voidBranchLeaf;

	// Kernel's own handle offers target metadata separately from resolved props. A branch decision
	// must never subscribe to an item's attrs: child registration can invalidate those at mount.
	type TargetView = KernelElement & { renderTarget(): RenderTarget };
	type TargetBranch = Snippet<[el: TargetView, body?: ElementBody, arg?: unknown]>;
	export const targetBranch: TargetBranch = targetBranchLeaf;

	function targetProps(el: KernelElement, target: RenderTarget) {
		return resolveRendererProps(
			target,
			el.class(),
			el.tag(),
			el.attributes(),
			el.resolvedMotion() as never,
			{
				presentationResolved: target.kind === 'component' && target.component === HtmlElement
			}
		);
	}
</script>

{#snippet elementBranchLeaf(el: KernelElement, body: ElementBody | undefined, arg: unknown)}
	<HtmlElement
		{...resolveRendererProps(
			HTML_ELEMENT_TARGET,
			el.class(),
			el.tag(),
			el.attributes(),
			el.resolvedMotion() as never,
			{ presentationResolved: true }
		)}
	>
		{@render body?.(arg)}
	</HtmlElement>
{/snippet}

{#snippet listBranchLeaf(el: KernelElement, body: ElementBody | undefined, arg: unknown)}
	<li {...el.attrs}>{@render body?.(arg)}</li>
{/snippet}

{#snippet voidBranchLeaf(el: TagView)}
	<svelte:element this={el.tag()} {...el.attrs} />
{/snippet}

{#snippet targetBranchLeaf(el: TargetView, body: ElementBody | undefined, arg: unknown)}
	{@const target = el.renderTarget()}
	<!-- The leaf is chosen once at init, but `base` stays live: a snippet base may become a component. -->
	{@render (target.kind === 'snippet' ? snippetTarget : componentTarget)(el, target, body, arg)}
{/snippet}

{#snippet snippetTarget(
	el: KernelElement,
	target: RenderTarget,
	body: ElementBody | undefined,
	arg: unknown
)}
	{@const { snippet, ...props } = targetProps(el, target)}
	{@const renderSnippet = snippet as Snippet<[Record<string | symbol, unknown>]>}
	{@render renderSnippet({ ...props, children: fixedChildren })}

	{#snippet fixedChildren()}
		{@render body?.(arg)}
	{/snippet}
{/snippet}

{#snippet componentTarget(
	el: KernelElement,
	target: RenderTarget,
	body: ElementBody | undefined,
	arg: unknown
)}
	<RendererAdapter
		component={(target as Extract<RenderTarget, { kind: 'component' }>).component}
		props={targetProps(el, target)}
		{...body ? { children: body } : {}}
		{...arg !== undefined ? { bodyArg: arg } : {}}
	/>
{/snippet}

{#snippet componentBranchLeaf(el: KernelElement, body: ElementBody | undefined, arg: unknown)}
	{@const renderer = el.renderer()}
	<RendererAdapter
		component={renderer.component as Component}
		props={renderer.props}
		{...body ? { children: body } : {}}
		{...arg !== undefined ? { bodyArg: arg } : {}}
	/>
{/snippet}
