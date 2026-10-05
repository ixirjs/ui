<script lang="ts" module>
	// The default icon's props, as a consumer would have passed them to `<Icon>`: after the preset.
	const ICON_PROPS = { class: 'h-full', 'aria-hidden': 'true' } as const;
</script>

<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { ICON_CLASS } from '$ixirjs/ui/components/icon/icon-class';
	import type { ChipCloseButtonProps } from './types';
	import CloseIcon from '$ixirjs/ui/icons/icon-close.svelte';

	let { icon = undefined, onclick = undefined, ...restProps }: ChipCloseButtonProps = $props();

	// Icon-only, so it carries its own name (a consumer's `aria-label` still wins). The `after:`
	// box pads the hit area to 24×24 (WCAG 2.5.8) without growing the chip.
	const el = Kernel.element(() => restProps, {
		preset: 'chip.close',
		class:
			'bg-foreground/0 hover:bg-foreground/5 active:bg-foreground/10 relative inline-flex aspect-square h-full cursor-pointer items-center justify-center rounded-xs p-0.5 after:absolute after:-inset-1',
		attrs: () => ({ type: 'button', 'aria-label': 'Remove', onclick })
	});
	// The default icon renders its element itself rather than mounting `<Icon>`: a chip list repeats
	// this part per chip, and the boundary was the whole cost of the default icon.
	const iconEl = Kernel.element(() => ICON_PROPS, { preset: 'icon', class: ICON_CLASS });
</script>

<button {...el.attrs}>{@render (icon ?? defaultIcon)()}</button>

{#snippet defaultIcon()}
	<div {...iconEl.attrs}><CloseIcon /></div>
{/snippet}
