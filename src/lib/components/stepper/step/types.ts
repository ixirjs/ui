import type { Snippet } from 'svelte';
import type { RenderProps, Base, SnippetProps, HtmlElementTagName } from '$ixirjs/ui/authoring';
import type { Factory } from '$ixirjs/ui/types';
import type { StepBond } from './bond.svelte';

// Snippet props
export interface StepSnippetProps extends SnippetProps {
	step: StepBond;
}

export type StepChildren = Snippet<[StepSnippetProps]>;

/**
 * `Step.Root` is renderless: it registers the step and renders `children`, with no element of its
 * own. It still extends `RenderProps` only so existing call sites keep type-checking (ADR 0011);
 * every render-surface member — `as`, `base`, `class`, `preset`, `presetLayer`, `variants`,
 * `motion`, `oninit` and any element attribute — is accepted and ignored.
 */
export interface StepRootProps<
	E extends HtmlElementTagName = 'div',
	B extends Base = Base
> extends RenderProps<E, B, StepChildren> {
	/**
	 * No effect: `Step.Root` renders no element. Style `Step.Header` instead.
	 * @deprecated Accepted for compatibility only.
	 */
	as?: Exclude<RenderProps<E, B, StepChildren>['as'], undefined>;
	/**
	 * No effect: `Step.Root` renders no element.
	 * @deprecated Accepted for compatibility only.
	 */
	base?: Exclude<RenderProps<E, B, StepChildren>['base'], undefined>;
	/**
	 * No effect: `Step.Root` renders no element. Style `Step.Header` instead.
	 * @deprecated Accepted for compatibility only.
	 */
	class?: Exclude<RenderProps<E, B, StepChildren>['class'], undefined>;
	/**
	 * No effect: `Step.Root` renders no element.
	 * @deprecated Accepted for compatibility only.
	 */
	preset?: Exclude<RenderProps<E, B, StepChildren>['preset'], undefined>;
	/**
	 * No effect: `Step.Root` renders no element.
	 * @deprecated Accepted for compatibility only.
	 */
	presetLayer?: Exclude<RenderProps<E, B, StepChildren>['presetLayer'], undefined>;
	/**
	 * No effect: `Step.Root` renders no element.
	 * @deprecated Accepted for compatibility only.
	 */
	variants?: Exclude<RenderProps<E, B, StepChildren>['variants'], undefined>;
	/**
	 * No effect: `Step.Root` renders no element.
	 * @deprecated Accepted for compatibility only.
	 */
	motion?: Exclude<RenderProps<E, B, StepChildren>['motion'], undefined>;
	/**
	 * No effect: `Step.Root` renders no element.
	 * @deprecated Accepted for compatibility only.
	 */
	oninit?: Exclude<RenderProps<E, B, StepChildren>['oninit'], undefined>;

	/** Content of the step: its header, body and the rest of its parts. */
	children?: StepChildren;

	// The step index (0-based).
	/**
	 * Step index (0-based) in the stepper sequence
	 * @default required
	 */
	index: number;

	// Whether this step is disabled. Default false.
	/**
	 * Whether this step is disabled
	 * @default false
	 */
	disabled?: boolean;

	// Whether this step is completed. Default false.
	/**
	 * Whether this step is completed
	 * @default false
	 */
	completed?: boolean;

	// Whether this step is optional. Default false.
	/**
	 * Whether this step is optional
	 * @default false
	 */
	optional?: boolean;

	// Custom factory for creating the step bond.
	/** Custom factory for creating step bond */
	factory?: Factory<StepBond>;
}

export interface StepIndicatorProps<
	E extends HtmlElementTagName = 'div',
	B extends Base = Base
> extends RenderProps<E, B, StepChildren> {}

export interface StepHeaderProps<
	E extends HtmlElementTagName = 'div',
	B extends Base = Base
> extends RenderProps<E, B, StepChildren> {}

export interface StepTitleProps<
	E extends HtmlElementTagName = 'div',
	B extends Base = Base
> extends RenderProps<E, B, StepChildren> {}

export interface StepDescriptionProps<
	E extends HtmlElementTagName = 'p',
	B extends Base = Base
> extends RenderProps<E, B, StepChildren> {}

export interface StepBodyProps<
	E extends HtmlElementTagName = 'div',
	B extends Base = Base
> extends RenderProps<E, B, StepChildren> {}

export interface StepSeparatorProps<
	E extends HtmlElementTagName = 'div',
	B extends Base = Base
> extends RenderProps<E, B, StepChildren> {}

export interface StepContentProps<
	E extends HtmlElementTagName = 'div',
	B extends Base = Base
> extends RenderProps<E, B, StepChildren> {}
