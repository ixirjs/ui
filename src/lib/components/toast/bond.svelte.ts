/**
 * Toast's shared object — a plain state class on the redesigned `Kernel`. The disclosure model
 * stays `createDisclosure`; the live-region and labelling ARIA it used to project are written in
 * the root's `attrs`, the title/description hand the root their ids at init, and the timeout is
 * one effect here.
 */
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import { createControlled, createDisclosure, type Disclosure } from '$ixirjs/ui/capability';
import type { StateChangeContext } from '$ixirjs/ui/types';
import type { ToastLabels, ToastPresets } from './types';

export type ToastBondProps = {
	id?: string;
	open: boolean;
	disabled: boolean;
	dismissible?: boolean;
	duration?: number;
	presets?: ToastPresets | undefined;
	labels?: Partial<ToastLabels> | undefined;
};

export const ToastContext = Kernel.context<ToastBond>('bond/toast');

type Commit = (next: boolean, context: StateChangeContext<ToastBond>) => void;

export class ToastBond {
	readonly name = 'toast';
	readonly props: ToastBondProps;
	readonly disclosure: Disclosure;
	readonly #open = createControlled({
		get: () => this.props.open,
		write: (open) => (this.props.open = open),
		bond: this
	});
	/** The Title's element id, once one has rendered. */
	titleId = $state<string | undefined>();
	/** The Description's element id, once one has rendered. */
	descriptionId = $state<string | undefined>();
	// Hover and focus hold the timer independently: leaving with the pointer must not resume a
	// toast that still has focus inside it (WCAG 2.2.1).
	#hovered = $state(false);
	#focused = $state(false);
	// Time left on the running countdown, and the duration it was armed for.
	#remaining = 0;
	#armed = 0;

	constructor(props: ToastBondProps) {
		this.props = props;
		this.disclosure = createDisclosure({
			get: () => this.props.open,
			set: (open) => this.#open.set(open)
		});
		// Closes an open toast after its configured duration; a pause keeps the time left.
		$effect(() => {
			const duration = this.props.duration ?? 0;
			if (!this.isOpen || duration <= 0) {
				this.#armed = 0;
				return;
			}
			if (this.#armed !== duration) {
				this.#armed = duration;
				this.#remaining = duration;
			}
			if (this.isPaused) return;
			const start = Date.now();
			const handle = setTimeout(() => {
				this.stageOpenChange({ reason: 'timeout' });
				this.close();
			}, this.#remaining);
			return () => {
				clearTimeout(handle);
				this.#remaining = Math.max(0, this.#remaining - (Date.now() - start));
			};
		});
	}

	static create(props: ToastBondProps): ToastBond {
		return new ToastBond(props);
	}

	get id(): string {
		return this.props.id ?? 'toast';
	}
	get rootId(): string {
		return Kernel.id(this.id, 'toast-root');
	}
	get closeId(): string {
		return Kernel.id(this.id, 'toast-close');
	}

	/** @internal The root wires how a new open state is written and reported. */
	bindCommit(commit: Commit): void {
		this.#open.bind(commit);
	}

	stageOpenChange(context: Pick<StateChangeContext, 'event' | 'reason'>): void {
		this.#open.stage(context);
	}

	takeOpenChangeContext(): Pick<StateChangeContext, 'event' | 'reason'> {
		return this.#open.take();
	}

	get isOpen(): boolean {
		return this.disclosure.isOpen;
	}

	/** Whether hover or focus is holding the auto-dismiss timer. */
	get isPaused(): boolean {
		return this.#hovered || this.#focused;
	}

	/** Holds (`true`) or releases the timer for one source; the root wires pointer and focus. */
	hold(source: 'pointer' | 'focus', held: boolean): void {
		if (source === 'pointer') this.#hovered = held;
		else this.#focused = held;
	}

	get isDisabled() {
		return this.props.disabled;
	}

	// `disabled` is the bond's own guard, layered around the shared disclosure.
	open() {
		if (this.props.disabled) return;
		this.disclosure.open();
	}

	close() {
		this.disclosure.close();
	}

	toggle() {
		if (this.props.disabled) return;
		this.disclosure.toggle();
	}
}
