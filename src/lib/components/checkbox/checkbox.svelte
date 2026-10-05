<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { Icon } from '$ixirjs/ui/components/icon';
	import CheckmarkRegularIcon from '$ixirjs/ui/icons/icon-checkmark.svelte';
	import type { CheckboxProps } from './types';
	import { animateCheckboxIndicator } from './motion.svelte';
	import './checkbox.css';

	const ID = $props.id();
	let {
		class: klass = '',
		checked = $bindable(false),
		indeterminate = $bindable(false),
		value = $bindable(undefined),
		group = $bindable(undefined),
		disabled = false,
		id,
		name,
		checkedContent,
		indeterminateContent,
		as = undefined,
		initial,
		enter,
		exit,
		animate = undefined,
		onchange,
		oninput,
		oncheckedchange,
		onblur,
		onfocus,
		onclick = undefined,
		presets = undefined,
		'aria-label': ariaLabel = undefined,
		'aria-labelledby': ariaLabelledby = undefined,
		'aria-describedby': ariaDescribedby = undefined,
		...restProps
	}: CheckboxProps = $props();

	// A group is opt-in: a caller who passes one gets group membership, everyone else `checked`.
	// Not `bind:group`: it sees only the inputs inside this one component, so a click replaced
	// the whole group with this box's value; and beside `bind:checked` it won, so the default
	// `[]` unticked every box that started ticked.
	const isChecked = $derived(group ? group.includes(value as string) : checked === true);
	const isIndeterminate = $derived(indeterminate === true);
	const showCheckmark = $derived(isChecked && !isIndeterminate);

	const overlayContent = $derived(
		isIndeterminate ? indeterminateSnippet : showCheckmark ? checkedSnippet : undefined
	);

	function handleChange(event: Event) {
		onchange?.(event);
	}

	function handleInput(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const nextChecked = input.checked;
		const changed = checked !== nextChecked;

		checked = nextChecked;
		if (group) {
			const rest = group.filter((entry) => entry !== value);
			group = nextChecked ? [...rest, value as string] : rest;
		}
		indeterminate = input.indeterminate;
		oninput?.(event);

		if (changed) {
			oncheckedchange?.(nextChecked, { event });
		}
	}

	// The native input is the control: focusable, named by `<label for>` / the `aria-*` props, and
	// toggled by Space natively. It covers the root, transparent, so a click anywhere on the box lands
	// on it; the root is decoration and carries the state as `data-checked` for styling. State classes
	// ride the consumer layer's `class` so they keep landing after the preset, as they always have.
	const el = Kernel.element(
		() => ({
			class: [
				'checkbox-root aspect-square shrink-0 text-foreground h-5 w-fit cursor-pointer rounded-sm outline-0 outline-offset-2 transition-colors duration-100',
				isChecked && 'bg-foreground',
				klass,
				'relative'
			],
			...restProps
		}),
		{
			preset: 'checkbox',
			class:
				'text-foreground bg-input relative flex h-10 w-auto items-center overflow-hidden rounded-md border',
			attrs: () => ({
				id: Kernel.id(ID, 'input-root'),
				'data-checked': isIndeterminate ? 'mixed' : isChecked
			}),
			as: () => as ?? 'div',
			motion: () =>
				initial || enter || exit || animate ? { initial, enter, exit, animate } : undefined
		}
	);
	const leaf = Kernel.render(el);

	// One transition pair for both indicators, built once; an overlay only ever plays one animation.
	const indicatorMotion = { enter: animateCheckboxIndicator(), exit: animateCheckboxIndicator() };
	// Declared here, not in the snippets: the seam owns effects and must be created during init, and
	// a snippet body is not init. `base` is the consumer's custom content, when there is one.
	const indeterminateEl = Kernel.element(() => ({}), {
		preset: 'checkbox.indeterminate',
		class:
			'checkbox-indeterminate pointer-events-none flex size-full scale-50 items-center justify-center rounded-inherit bg-current',
		layer: () => presets?.indeterminate,
		base: () => indeterminateContent,
		motion: () => indicatorMotion
	});
	const checkmarkEl = Kernel.element(() => ({}), {
		preset: 'checkbox.checkmark',
		class:
			'checkbox-indicator text-accent pointer-events-none flex h-full content-center items-center justify-center overflow-hidden p-0.5',
		layer: () => presets?.checkmark,
		base: () => checkedContent,
		motion: () => indicatorMotion
	});
	const indeterminateLeaf = Kernel.render(indeterminateEl);
	const checkmarkLeaf = Kernel.render(checkmarkEl);
</script>

{@render leaf(el, body)}

{#snippet body()}
	<input
		checked={isChecked}
		bind:indeterminate
		{value}
		{id}
		{name}
		{disabled}
		type="checkbox"
		class="checkbox-input absolute inset-0 m-0 size-full cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed"
		aria-label={ariaLabel}
		aria-labelledby={ariaLabelledby}
		aria-describedby={ariaDescribedby}
		{onclick}
		onchange={handleChange}
		oninput={handleInput}
		{onblur}
		{onfocus}
	/>

	{@render overlayContent?.()}
{/snippet}

{#snippet indeterminateSnippet()}
	{@render indeterminateLeaf(indeterminateEl)}
{/snippet}

{#snippet checkedSnippet()}
	{@render checkmarkLeaf(checkmarkEl, checkedContent ? undefined : checkmarkIcon)}
{/snippet}

{#snippet checkmarkIcon()}
	<Icon class="h-full p-0" src={CheckmarkRegularIcon} />
{/snippet}
