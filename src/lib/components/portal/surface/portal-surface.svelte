<script lang="ts" generics="E extends HtmlElementTagName = 'div', B extends Base = Base">
	import { untrack } from 'svelte';
	import { DEV } from 'esm-env';
	import { createAttachmentKey } from 'svelte/attachments';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import {
		PortalContext,
		type PortalBond
	} from '$ixirjs/ui/components/portal/instance/bond.svelte';
	import {
		describePortalTarget,
		PortalsContext,
		resolveTeleportTarget
	} from '$ixirjs/ui/components/portal/registry';
	import { hasUnresolvedExplicitTarget } from '$ixirjs/ui/components/portal/registry/utils';
	import { port } from '$ixirjs/ui/utils/port';
	import type { PortalSurfaceProps } from '$ixirjs/ui/components/portal/types';
	import type { Base, HtmlElementTagName } from '$ixirjs/ui/authoring';
	import type { PresetLike } from '$ixirjs/ui/preset';
	import ActivePortal from '$ixirjs/ui/components/portal/mounting/active-portal.svelte';

	let {
		portal = undefined,
		owner = undefined,
		band = undefined,
		order = undefined,
		'z-index': zIndex = undefined,
		as = undefined,
		base = undefined,
		children,
		style = undefined,
		// Surface-owned markers, written in `attrs`: pulled out so a consumer's copy cannot override them.
		'data-band': _band = undefined,
		'data-portal': _portal = undefined,
		...restProps
	}: PortalSurfaceProps<E, B> = $props();

	const portalsBond = PortalsContext.get();
	const ambientPortal = PortalContext.get();
	const targetPortal = $derived(resolveTeleportTarget(portalsBond, portal, ambientPortal));
	const targetElement = $derived(targetPortal?.sinkElement);
	const unresolvedExplicitTarget = $derived(hasUnresolvedExplicitTarget(portalsBond, portal));
	const isOpen = $derived(owner ? owner.isOpen : true);
	// Creates the owner's rank cell here, outside the derived below: a signal created inside a
	// derived is not tracked by it (PortalsBond.rankOf).
	untrack(() => owner && portalsBond?.rankOf(owner, 0));
	const liveRank = $derived(
		owner !== undefined && band !== undefined && targetPortal
			? (portalsBond?.rankOf(owner, band, targetPortal) ?? 0)
			: 0
	);
	type RankedEnrollment = {
		owner: NonNullable<typeof owner>;
		band: NonNullable<typeof band>;
		portal: PortalBond;
		rank: number;
	};
	// The last live enrollment, remembered by `rank` itself: plain memory, not a signal, so no
	// effect writes it back after render.
	let retainedEnrollment: RankedEnrollment | undefined;
	// Preserve rank only while the same enrollment closes and its exit animation runs — and never
	// for a disposed owner: a disposed bond keeps reporting its open state, but its elevation must
	// fall back to the band base once the stack drops it.
	const rank = $derived.by(() => {
		const disposed = owner?.isDisposed === true;
		if (liveRank > 0) {
			// `liveRank > 0` implies owner, band and target all resolved.
			retainedEnrollment = disposed
				? undefined
				: { owner: owner!, band: band!, portal: targetPortal!, rank: liveRank };
			return liveRank;
		}
		const kept = retainedEnrollment;
		if (
			kept &&
			!disposed &&
			kept.owner === owner &&
			kept.band === band &&
			kept.portal === targetPortal
		) {
			return kept.rank;
		}
		retainedEnrollment = undefined;
		return 0;
	});
	const z = $derived(
		targetPortal && band !== undefined
			? targetPortal.elevation({ band, relation: order, rank, 'z-index': zIndex })
			: undefined
	);
	const surfaceStyle = $derived(
		z === undefined ? style : [style, `z-index: ${z}; --ixir-z: ${z}`].filter(Boolean).join('; ')
	);

	// A lazy owner (closed Popover/Tooltip) renders nothing here. Folded into this existing dispatch
	// rather than a new one, so no family gains a hydration anchor.
	const content = $derived(targetElement && owner?.isSurfaceMounted !== false ? ui : undefined);

	$effect(() => {
		if (!owner || band === undefined || !targetPortal || !isOpen || owner.isDisposed) return;
		return portalsBond?.enrollOverlay(owner, band, targetPortal);
	});

	// Created only in DEV: an effect may be allocated conditionally at init, so production pays none.
	if (DEV)
		$effect(() => {
			if (unresolvedExplicitTarget) {
				const fallback = targetPortal
					? ` using fallback portal "${targetPortal.props.id}".`
					: ' no fallback portal resolved; nothing is ported.';
				console.warn(
					`[ixirjs] <PortalSurface${describePortalTarget(portal)}>: explicit portal target did not resolve;${fallback}`
				);
				return;
			}
			if (!targetElement) {
				console.warn(
					`[ixirjs] <PortalSurface${describePortalTarget(portal)}>: no portal sink resolved; nothing is ported.`
				);
				return;
			}
			if (band === undefined && (order !== undefined || zIndex !== undefined)) {
				console.warn(
					`[ixirjs] <PortalSurface${describePortalTarget(portal)}>: \`order\`/\`z-index\` need a \`band\`; both are ignored without one.`
				);
			}
		});

	function teleport(node: HTMLElement) {
		return port(node, targetElement);
	}

	// Re-port rides the re-render, same mechanism as Teleport — key minted once, `teleport` rebuilt
	// as a closure over the current target, reinstalled when the `data-portal`/sink reads below
	// re-render the part. See docs/architecture/portal.md §Mounting.
	const teleportKey = createAttachmentKey();

	// The surface owns its elevation style and band markers: the consumer's `style` is merged into
	// `surfaceStyle` and its `data-band`/`data-portal` are destructured away, so `attrs` (which sits
	// before consumer props) still has the last word on all three.
	const el = Kernel.element(() => restProps, {
		class: '',
		as: () => as,
		base: () => base,
		// Infra surface with no preset slot — the layer arrives with the outer part's props packet.
		// A root that hands its props here passes its `presets` slot as `presetLayer`, and its
		// driver motion as `defaults` (Drawer.Root fades its surface) — the same two PortalHost forwards.
		layer: () => restProps.presetLayer as PresetLike | undefined,
		attrs: () => ({
			[teleportKey]: teleport,
			style: surfaceStyle,
			'data-band': band,
			'data-portal': targetPortal?.props.id
		})
	});
	const leaf = Kernel.render(el);
</script>

{@render content?.()}

{#snippet ui()}
	{@render leaf(el, surfaceBody)}
{/snippet}

{#snippet surfaceBody()}
	<!-- `ui` exists only after targetElement resolved from this concrete target. -->
	<ActivePortal portal={targetPortal!}>
		{@render children?.({ portal: targetPortal!, z })}
	</ActivePortal>
{/snippet}
