import { resizeObserver } from '$ixirjs/ui/attachments/resize-observer.svelte';

const EMPTY: { width?: number; height?: number } = Object.freeze({});

// current is empty until the element is attached and first measured.
export function container() {
	let element = $state<HTMLElement>();
	let size = $state.raw<{ width: number; height: number }>();

	$effect(() => {
		if (!element) return;

		return resizeObserver(() => {
			const width = element!.clientWidth;
			const height = element!.clientHeight;
			// Gated: an observer tick that did not change the box wakes no reader.
			if (size?.width !== width || size?.height !== height) size = { width, height };
		})(element);
	});

	return {
		// The stored object (replaced on change, never mutated), or an empty one before measuring.
		get current(): { width?: number; height?: number } {
			return size ?? EMPTY;
		},
		attach: (node: HTMLElement) => {
			element = node;
		}
	};
}
