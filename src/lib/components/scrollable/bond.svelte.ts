/**
 * Scrollable's shared object — a plain state class on the redesigned `Kernel`. Scroll geometry
 * and drag stay here; the track press and thumb drag handlers the pointer policies used to project
 * are written in those parts, and elements are found by the ids the parts render.
 */
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import { clamp } from '$ixirjs/ui/utils/math';
import type { ScrollablePresets } from './types';

export type ScrollableBondProps = {
	id?: string;
	scrollX: number;
	scrollY: number;
	scrollWidth: number;
	scrollHeight: number;
	clientWidth: number;
	clientHeight: number;
	disabled: boolean;
	// Whether custom scrollbars are visible.
	open: boolean;
	isScrolling?: boolean | undefined;
	/** Per-instance presentation layers, one per part. */
	presets?: ScrollablePresets | undefined;
};

export type ScrollableBondElements = {
	root: HTMLElement;
	container: HTMLElement;
	content: HTMLElement;
	trackX: HTMLElement;
	trackY: HTMLElement;
	thumbX: HTMLElement;
	thumbY: HTMLElement;
};

export type ScrollAxis = 'x' | 'y';

export const ScrollableContext = Kernel.context<ScrollableBond>('bond/scrollable');

const byId = (id: string) =>
	typeof document === 'undefined' ? undefined : (document.getElementById(id) ?? undefined);

export class ScrollableBond {
	readonly name = 'scrollable';
	readonly props: ScrollableBondProps;
	readonly #parent: ScrollableBond | undefined;
	// Resolved once per drag: a pointermove then reads no ids and forces no layout.
	#drag: { container: HTMLElement; size: number; max: number; origin: number } | undefined;

	constructor(props: ScrollableBondProps, parent?: ScrollableBond) {
		this.props = props;
		this.#parent = parent ?? ScrollableContext.get();
	}

	static create(props: ScrollableBondProps): ScrollableBond {
		return new ScrollableBond(props);
	}
	static get = (): ScrollableBond | undefined => ScrollableContext.get();

	get id(): string {
		return this.props.id ?? 'scrollable';
	}
	/** The id a part renders: `scrollable-<part>-<seed>`. */
	partId(part: keyof ScrollableBondElements): string {
		return Kernel.id(this.id, `scrollable-${part}`);
	}

	get parent() {
		return this.#parent;
	}

	/** The rendered elements, by the ids the parts render. `content` renders no id. */
	get elements(): { [K in keyof ScrollableBondElements]?: HTMLElement | undefined } {
		const id = (part: keyof ScrollableBondElements) => byId(this.partId(part));
		return {
			get root() {
				return id('root');
			},
			get container() {
				return id('container');
			},
			get trackX() {
				return id('trackX');
			},
			get trackY() {
				return id('trackY');
			},
			get thumbX() {
				return id('thumbX');
			},
			get thumbY() {
				return id('thumbY');
			}
		};
	}

	scrollTo(x: number, y: number) {
		this.elements.container?.scrollTo(x, y);
	}

	scrollBy(x: number, y: number) {
		this.elements.container?.scrollBy(x, y);
	}

	scrollIntoView(element: Element, options?: ScrollIntoViewOptions) {
		const container = this.elements.container;
		if (container && container.contains(element)) {
			element.scrollIntoView(options);
		}
	}

	updateScrollState() {
		const container = this.elements.container;
		if (!container) return;

		// Write only what moved: a scroll tick then wakes the readers of one axis, not all six.
		const props = this.props;
		const next = {
			scrollX: container.scrollLeft,
			scrollY: container.scrollTop,
			scrollWidth: container.scrollWidth,
			scrollHeight: container.scrollHeight,
			clientWidth: container.clientWidth,
			clientHeight: container.clientHeight
		};
		for (const key in next) {
			const k = key as keyof typeof next;
			if (props[k] !== next[k]) props[k] = next[k];
		}
	}

	getThumbXPosition(): number {
		const { scrollX, clientWidth, scrollWidth } = this.props;
		if (scrollWidth <= clientWidth) return 0;
		const thumbSize = this.getThumbXSize();
		const maxPosition = 100 - thumbSize;
		const scrollPercentage = scrollX / (scrollWidth - clientWidth);
		return scrollPercentage * maxPosition;
	}

	getThumbYPosition(): number {
		const { scrollY, clientHeight, scrollHeight } = this.props;
		if (scrollHeight <= clientHeight) return 0;
		const thumbSize = this.getThumbYSize();
		const maxPosition = 100 - thumbSize;
		const scrollPercentage = scrollY / (scrollHeight - clientHeight);
		return scrollPercentage * maxPosition;
	}

	getThumbXSize(): number {
		const { clientWidth, scrollWidth } = this.props;
		if (scrollWidth <= clientWidth) return 100;
		return (clientWidth / scrollWidth) * 100;
	}

	getThumbYSize(): number {
		const { clientHeight, scrollHeight } = this.props;
		if (scrollHeight <= clientHeight) return 100;
		return (clientHeight / scrollHeight) * 100;
	}

	get canScrollX(): boolean {
		const { scrollWidth, clientWidth } = this.props;
		return scrollWidth > clientWidth;
	}

	get canScrollY(): boolean {
		const { scrollHeight, clientHeight } = this.props;
		return scrollHeight > clientHeight;
	}

	/** Max scroll distance on one axis; 0 when that axis does not overflow. */
	#maxScroll(axis: ScrollAxis): number {
		const container = this.elements.container;
		if (!container) return 0;
		return axis === 'x'
			? container.scrollWidth - container.clientWidth
			: container.scrollHeight - container.clientHeight;
	}

	/** Jump to the pressed fraction of the track. `percent` comes from the track press. */
	scrollToTrackFraction(axis: ScrollAxis, percent: number) {
		const container = this.elements.container;
		if (!container) return;
		const target = (percent / 100) * this.#maxScroll(axis);
		if (axis === 'x') container.scrollLeft = target;
		else container.scrollTop = target;
	}

	beginThumbDrag(axis: ScrollAxis) {
		const { container } = this.elements;
		const track = axis === 'x' ? this.elements.trackX : this.elements.trackY;
		// Stage `isScrolling` only once the drag can actually run, so a press with no container
		// cannot leave the scrollbars pinned visible.
		if (!container) return;
		const rect = track?.getBoundingClientRect();
		this.#drag = rect && {
			container,
			size: axis === 'x' ? rect.width : rect.height,
			max: this.#maxScroll(axis),
			origin: axis === 'x' ? container.scrollLeft : container.scrollTop
		};
		this.props.isScrolling = true;
	}

	dragThumbBy(axis: ScrollAxis, delta: number) {
		const drag = this.#drag;
		if (!drag || !this.props.isScrolling || drag.size <= 0) return;

		const { container, max } = drag;
		const next = clamp(drag.origin + (delta / drag.size) * max, 0, max);
		if (axis === 'x') container.scrollLeft = next;
		else container.scrollTop = next;
	}

	endThumbDrag() {
		this.#drag = undefined;
		this.props.isScrolling = false;
	}
}
