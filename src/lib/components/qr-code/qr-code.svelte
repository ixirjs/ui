<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { QRCodeBrowser } from '@qrcode-js/browser';
	import type { QRCodeProps } from './types';

	type Render = typeof QRCodeBrowser;

	let {
		value = '',
		finder = {
			round: 0.5
		},
		dots = {
			scale: 0.75,
			round: 1
		},
		drawFunction = 'telegram',
		gradient = undefined,
		logo = undefined,
		margin = undefined,
		qr = undefined,
		label = undefined,
		...restProps
	}: QRCodeProps = $props();

	let canvasElement: HTMLCanvasElement | undefined = $state();

	let clientWidth = $state(0);
	let render: Render | undefined = $state();
	// One renderer per canvas: `setOptions` replaces every option, so reuse redraws nothing stale.
	let qrcode: ReturnType<Render> | undefined;
	let qrCanvas: HTMLCanvasElement | undefined;

	// Loaded client-side only: an effect never runs on the server, and `alive` drops a result that
	// lands after unmount instead of writing state on a destroyed component.
	$effect(() => {
		let alive = true;
		import('@qrcode-js/browser')
			.then((result) => {
				if (alive) render = result.QRCodeBrowser;
			})
			.catch((error) => {
				if (alive) console.warn('[ixirjs] QRCode could not load @qrcode-js/browser.', error);
			});
		return () => {
			alive = false;
		};
	});

	$effect(() => {
		// A zero width (not laid out yet, or hidden) has nothing to draw.
		if (!canvasElement || !render || clientWidth === 0) return;

		// Read once per draw and deliberately untracked (computed style is not reactive): a theme
		// switch that changes only `color` repaints on the next value/size change, not by itself.
		const color = getComputedStyle(canvasElement).color;

		if (qrCanvas !== canvasElement) {
			qrcode = render(canvasElement);
			qrCanvas = canvasElement;
		}

		qrcode!.setOptions({
			text: value,
			size: clientWidth,
			color,
			dots,
			finder,
			drawFunction,
			...(gradient && { gradient }),
			...(margin && { margin }),
			...(logo && { logo }),
			...(qr && { qr })
		});

		qrcode!.draw();
	});

	const el = Kernel.element(() => restProps, { preset: 'qr-code', class: '' });
</script>

<div {...el.attrs}>
	<div bind:clientWidth class="size-full" role="img" aria-label={label ?? value}>
		<canvas
			{@attach (node) => {
				canvasElement = node;
			}}
			width={clientWidth}
			height={clientWidth}
		></canvas>
	</div>
</div>
