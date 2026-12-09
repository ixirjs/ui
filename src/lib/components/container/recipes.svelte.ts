/**
 * Container as a plain function — the one definition of its `Kernel.element` config.
 * `container.svelte` calls it; the `ixir()` Vite plugin's fusion calls the same recipe from a
 * generated component (`fuse.json`) for a call site with plain children and no `bind:`.
 */
import { createAttachmentKey } from 'svelte/attachments';
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import { resizeObserver } from '$ixirjs/ui/attachments/resize-observer.svelte';
import type { ContainerProps } from './types';

type Props = () => Record<string, unknown>;

/** The container's own props, each read live through a thunk. */
export type ContainerRootInput = {
	readonly type: () => ContainerProps['type'];
	readonly name: () => ContainerProps['name'];
	/**
	 * Where the measured size goes. The shipped part writes its `clientWidth`/`clientHeight`; a fused
	 * unit passes none, since nothing there can read the size (a `bind:` or a children snippet's
	 * argument refuses fusion), so it attaches no observer.
	 */
	readonly size?: (width: number, height: number) => void;
};

/** `id` is unused: a container derives no part ids. */
export function containerRoot(_id: string, input: ContainerRootInput, rest: Props) {
	const type = () => input.type() ?? 'inline-size';
	const containerTypeStype = $derived(type() ? `container-type: ${type()};` : '');
	const containerNameStyle = $derived(input.name() ? `container-name: ${input.name()};` : '');

	// The attachment travels through `attrs` as a symbol key. Minted ONCE per instance, not per
	// resolution: a fresh key — or a fresh function — each time would tear the observer down and
	// rebuild it on every invalidation.
	const size = input.size;
	const measureKey = size && createAttachmentKey();
	const measure = (node: HTMLElement) => {
		const updateSize = () => size!(node.clientWidth, node.clientHeight);
		updateSize();

		return resizeObserver(updateSize)(node);
	};

	const el = Kernel.element(rest, {
		preset: 'container',
		class: 'border-border',
		attrs: () => {
			const style = [containerTypeStype, containerNameStyle].filter(Boolean).join(' ');
			return measureKey ? { [measureKey]: measure, style } : { style };
		}
	});
	return { bond: undefined, el };
}
