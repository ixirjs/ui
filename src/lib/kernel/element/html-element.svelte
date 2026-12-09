<script lang="ts" generics="T extends HtmlElementTagName">
	import { untrack } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { element } from '$ixirjs/ui/kernel/resolve/element.svelte';
	import { extractMotion, resolveMotionLayers } from '$ixirjs/ui/kernel/resolve/motion';
	import { useElementMotion } from './use-element-motion.svelte';
	import {
		divLocal,
		dynamicLocal,
		divGlobal,
		dynamicGlobal,
		type ElementBody,
		type ElementBranch,
		type ElementView
	} from '$ixirjs/ui/kernel/render/element-branches.svelte';
	import type { ElementType, HtmlElementProps, HtmlElementTagName } from './types';

	type Element = ElementType<T>;

	// `class`, `preset`, `variants` and `defaults` stay in `restProps`: the Kernel interprets them.
	let {
		as = 'div' as T,
		motion: motionProp = undefined,
		__presentationResolved = false,
		global = true,
		initial = undefined,
		enter = undefined,
		exit = undefined,
		animate = undefined,
		onmount = undefined,
		ondestroy = undefined,
		onintroend = undefined,
		onexitend = undefined,
		children = undefined,
		...restProps
	}: HtmlElementProps<T> & Omit<HTMLAttributes<Element>, keyof HtmlElementProps<T>> = $props();

	// Kernel marks already-resolved presentation at initialization. Mounted directly, the element
	// resolves through the same seam every part does. Its tag stays the live `as` prop, not the
	// handle's init-time `tag()`: a directly mounted element has always followed a changing `as`.
	const resolvedPresentation = untrack(() => __presentationResolved);
	const directMotion = $derived(
		extractMotion({ motion: motionProp, initial, enter, exit, animate })
	);
	const el = resolvedPresentation
		? undefined
		: element(() => restProps, {
				class: '',
				as: () => as,
				motion: () => directMotion as never
			});
	const resolvedMotion = $derived(
		el ? (el.resolvedMotion() as never) : resolveMotionLayers<Element>([directMotion])
	);

	const motion = useElementMotion<Element>({
		motion: () => resolvedMotion,
		onmount: () => onmount,
		ondestroy: () => ondestroy,
		onintroend: () => onintroend,
		onexitend: () => onexitend,
		once: true
	});

	const hasTransitions = $derived(motion.hasTransitions);

	// Raw for the shared transition leaves, which decorate the attrs themselves (`motionAttrs`).
	// eslint-disable-next-line @typescript-eslint/no-explicit-any -- loose passthrough spread onto a polymorphic element; `unknown` values can't satisfy attribute types
	const rawAttrs = $derived((el ? el.attrs : restProps) as Record<string, any>);
	// attach transition-end handlers only when transitions exist — they can't fire on a bare element
	// eslint-disable-next-line @typescript-eslint/no-explicit-any -- same polymorphic spread as above
	const elementProps = $derived(motion.decorate({ ...rawAttrs }) as Record<string, any>);

	// Only the bare pair reads these now; the transition arms take `motion` whole and destructure it
	// inside the shared snippet.
	const applyInitial = motion.applyInitial;
	const attachFunction = motion.attach;

	// The shared leaves read their operands off a view rather than taking them as arguments. This
	// file presents its own — built ONCE, over the `$derived`s above, so the closures are
	// per-instance and not per-render.
	//
	// `spread` is the attrs, `class` already among them, because that is what the leaves consume.
	// Typed aliases preserve optional arguments without per-call default-value signals.
	const bareDiv: ElementBranch = bareDivLeaf;
	const bareElement: ElementBranch = bareElementLeaf;
	const view = {
		tag: () => as,
		spread: () => rawAttrs,
		motion: () => motion
	};
</script>

<!-- The rich path had no literal-div branch, so every element it rendered paid `<svelte:element>`'s
     three hydration anchors where a static tag pays one. The bare pair below has had that branch for a
     while; the TRANSITION arms did not, and they are the ones this file exists for.

     They do now, by delegating to the same `element-branches.svelte` the other two seams render
     through. The reason they could not before was real but narrower than it read: `{@attach}` and
     `in:`/`out:` are inline-only and cannot be passed or forwarded — but the shared snippets INLINE
     them, and take the motion instance as an ordinary parameter. So the syntax never crosses the
     boundary; only the rune does.

     The bare pair stays local, because the shared `divBranch`/`dynamicBranch` deliberately ignore
     motion and attach nothing. A bare `HtmlElement` still needs `attach` — that is what drives
     `animate`, `onmount` and `ondestroy` on an element with no transition. Sharing that pair would
     need two more leaves, which nothing else can reach today. -->
{@render (!hasTransitions
	? as === 'div'
		? bareDiv
		: bareElement
	: global
		? as === 'div'
			? divGlobal
			: dynamicGlobal
		: as === 'div'
			? divLocal
			: dynamicLocal)(view, children)}

<!-- The pair takes the same two parameters as the shared leaves so the single ternary dispatch above
     stays one call signature; both read their operands from this component's own state instead,
     `elementProps` being the decorated attrs the shared leaves derive for themselves. -->
{#snippet bareDivLeaf(_view: ElementView, _body: ElementBody | undefined)}
	<div {@attach applyInitial} {@attach attachFunction} {...elementProps}>
		{@render children?.()}
	</div>
{/snippet}

{#snippet bareElementLeaf(_view: ElementView, _body: ElementBody | undefined)}
	<svelte:element this={as} {@attach applyInitial} {@attach attachFunction} {...elementProps}>
		{@render children?.()}
	</svelte:element>
{/snippet}
