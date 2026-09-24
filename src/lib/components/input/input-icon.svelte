<script lang="ts">
	import { Icon, type IconProps } from '$ixirjs/ui/components/icon';
	import { InputContext } from './bond.svelte';

	let {
		class: klass = '',
		preset = 'input.icon',
		children = undefined,
		...restProps
	}: IconProps = $props();

	// Optional context: a bare <Input.Icon> has no root to take a layer from. The consumer's own
	// `presetLayer` still wins, since it arrives later in the spread.
	const bond = InputContext.get();
</script>

<Icon
	{preset}
	presetLayer={bond?.props.presets?.icon}
	class={[
		'flex aspect-square h-full items-center justify-center bg-transparent text-sm leading-0 size-4 p-0',
		'$preset',
		klass
	]}
	{...restProps}
>
	{@render children?.({})}
</Icon>
