/**
 * Step's parts as plain functions — the ONE definition of what each part does at init.
 * Each `step-*.svelte` calls its recipe and renders the result; the `ixir()` Vite plugin's fusion
 * calls the same recipes from one generated component per static `<Step.Root>` subtree
 * (`fuse.json`). Every recipe runs during a component's init: `Kernel.element`, context and
 * `onDestroy` need an owner.
 *
 * Every part dispatches (`as`/`base` stay available to a consumer), so each returns
 * `{ el, leaf, args }`; `as`/`base` are read from the props, which the Kernel keeps off the element.
 * `Step.Body` has no recipe: it renders nothing, and a fused unit renders it from the call site.
 */
import { onDestroy, untrack } from 'svelte';
import type { Base } from '$ixirjs/ui/authoring';
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import { StepperContext } from '$ixirjs/ui/components/stepper/bond.svelte';
import type { Factory } from '$ixirjs/ui/types';
import { StepBond, StepContext } from './bond.svelte';
import { passthrough } from './snippets.svelte';

type Props = () => Record<string, unknown>;

const asOf = (rest: Props) => rest().as as string | undefined;
const baseOf = (rest: Props) => rest().base as Base | undefined;

/** The step a part belongs to — the Root's shared Bond, or a thrown usage error. */
export const stepBond = (part: string) =>
	StepContext.getOrThrow(`<Step.${part} /> must be used within a <Step.Root />`);

/** The root's own props, each read live through a thunk (an accessor literal is V8's slow path). */
export type StepRootInput = {
	readonly index: () => number;
	readonly disabled: () => boolean | undefined;
	readonly completed: () => boolean | undefined;
	readonly optional: () => boolean | undefined;
	/** Read once, at init, by design. */
	readonly factory?: Factory<StepBond> | undefined;
};

/**
 * Builds, shares and registers the step's Bond. Renderless: its leaf is `passthrough`, which
 * renders the children alone, so there is no element (`el` is undefined) and no rest props.
 * Shared even in a sealed unit: every part dispatches, so a consumer `base` may read it.
 */
export function stepRoot(id: string, input: StepRootInput) {
	const bondProps = {
		get id() {
			return id;
		},
		get index() {
			return input.index();
		},
		get disabled() {
			return input.disabled() ?? false;
		},
		get completed() {
			return input.completed() ?? false;
		},
		get optional() {
			return input.optional() ?? false;
		}
	};
	const build = input.factory;
	const bond = StepContext.share(build ? build(bondProps) : StepBond.create(bondProps));
	// Registered at init — document order — and released on teardown.
	const unmountStep = bond.mount(bond);
	onDestroy(() => unmountStep());
	return { bond, el: undefined, leaf: passthrough, args: { step: bond } };
}

/** The step's rendered container: group semantics and the label linkage live here. */
export function stepHeader(rest: Props, bond = stepBond('Header')) {
	const el = Kernel.element(rest, {
		preset: 'stepper.step.header',
		class: 'font-medium text-sm flex flex-col',
		state: bond,
		as: () => asOf(rest),
		base: () => baseOf(rest),
		attrs: () => {
			const attrs: Record<string, unknown> = {
				id: bond.partId('header'),
				...bond.statusAttrs,
				role: 'group',
				'aria-disabled': bond.isDisabled
			};
			if (bond.titleId) attrs['aria-labelledby'] = bond.titleId;
			if (bond.descriptionId) attrs['aria-describedby'] = bond.descriptionId;
			return attrs;
		}
	});
	return { el, leaf: Kernel.render(el), args: { step: bond } };
}

export function stepTitle(rest: Props, bond = stepBond('Title')) {
	// The part hands the header its id at init; a consumer id wins on the element and is followed.
	const id = untrack(() => rest().id as string | undefined) ?? bond.partId('title');
	bond.titleId = id;

	const el = Kernel.element(rest, {
		preset: 'stepper.step.title',
		class: 'border-border font-medium text-sm',
		state: bond,
		as: () => asOf(rest) ?? 'div',
		base: () => baseOf(rest),
		attrs: () => ({ id })
	});
	return { el, leaf: Kernel.render(el), args: { step: bond } };
}

export function stepDescription(rest: Props, bond = stepBond('Description')) {
	// The part hands the header its id at init; a consumer id wins on the element and is followed.
	const id = untrack(() => rest().id as string | undefined) ?? bond.partId('description');
	bond.descriptionId = id;

	const el = Kernel.element(rest, {
		preset: 'stepper.step.description',
		class: 'border-border text-xs text-muted-foreground',
		state: bond,
		as: () => asOf(rest) ?? 'p',
		base: () => baseOf(rest),
		attrs: () => ({ id })
	});
	return { el, leaf: Kernel.render(el), args: { step: bond } };
}

export function stepIndicator(rest: Props, bond = stepBond('Indicator')) {
	const el = Kernel.element(rest, {
		preset: 'stepper.step.indicator',
		class:
			'flex h-8 w-8 items-center justify-center border-border rounded-full border-2 transition-colors transition-all',
		state: bond,
		as: () => asOf(rest),
		base: () => baseOf(rest),
		// The status classes ride the instance layer: applied after the preset, before the consumer.
		layer: () => ({
			class: bond.isActive
				? 'bg-primary border-primary text-primary-foreground font-bold'
				: bond.isCompleted
					? 'bg-primary border-primary text-primary-foreground'
					: 'border-border bg-background'
		}),
		attrs: () => ({
			id: bond.partId('indicator'),
			'aria-current': bond.isActive ? 'step' : undefined,
			...bond.statusAttrs,
			role: 'presentation'
		})
	});
	return { el, leaf: Kernel.render(el), args: { step: bond } };
}

export function stepSeparator(rest: Props, bond = stepBond('Separator')) {
	const stepper = StepperContext.getOrThrow(
		'StepSeparator must be used within a Stepper component.'
	);

	const el = Kernel.element(rest, {
		preset: 'stepper.step.separator',
		class: 'flex-1 data-[active=true]:bg-primary data-[completed=true]:bg-primary/70',
		state: bond,
		as: () => asOf(rest),
		base: () => baseOf(rest),
		// The orientation classes ride the instance layer: applied after the preset, before the consumer.
		layer: () => ({
			class: `${stepper.props.orientation === 'vertical' ? 'h-8 w-0.5 mx-auto' : 'h-0.5 w-full my-auto'} bg-border`
		}),
		attrs: () => ({
			id: bond.partId('separator'),
			'aria-hidden': 'true',
			role: 'presentation',
			...bond.statusAttrs
		})
	});
	return { el, leaf: Kernel.render(el), args: { step: bond } };
}
