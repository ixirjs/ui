/**
 * Alert's shared object — a plain state class on the redesigned `Kernel`.
 *
 * Same surface the family always had (`{ alert }` in snippets, `getBond`, `factory`,
 * `AlertBond.create`) and none of the runtime: no capability registry, no node registry, no Atoms.
 * The live region the alert projects (`role="alert"`, which already implies assertive + atomic) and
 * the ids its Title and Description render are written literally by the parts.
 * `docs/research/whiteboard-2026-08.md`.
 */
import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
import type { StateChangeContext } from '$ixirjs/ui/types';
import type { AlertLabels, AlertPresets } from './types';

export type AlertBondProps = {
	id?: string | undefined;
	disabled?: boolean | undefined;
	extend?: Record<string, unknown> | undefined;
	/** Absent means open: an alert is shown until something closes it. */
	open?: boolean | undefined;
	presets?: AlertPresets | undefined;
	labels?: Partial<AlertLabels> | undefined;
};

type Commit = (next: boolean, context: StateChangeContext<AlertBond>) => void;

const TABBABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const AlertContext = Kernel.context<AlertBond>('bond/alert');

export class AlertBond {
	readonly name = 'alert';
	readonly props: AlertBondProps;
	/** Whether a Title / Description rendered; each writes its flag at init, the root names them. */
	hasTitle = $state(false);
	hasDescription = $state(false);
	#commit: Commit | undefined;

	constructor(props: AlertBondProps = {}) {
		this.props = props;
	}

	static create(props: AlertBondProps = {}): AlertBond {
		return new AlertBond(props);
	}

	/** The family's identity seed — the root's `$props.id()`. */
	get id(): string {
		return this.props.id ?? 'alert';
	}
	get rootId(): string {
		return Kernel.id(this.id, 'alert-root');
	}
	get iconId(): string {
		return Kernel.id(this.id, 'alert-icon');
	}
	get titleId(): string {
		return Kernel.id(this.id, 'alert-title');
	}
	get descriptionId(): string {
		return Kernel.id(this.id, 'alert-description');
	}
	get closeId(): string {
		return Kernel.id(this.id, 'alert-close');
	}
	get isDisabled(): boolean {
		return this.props.disabled ?? false;
	}
	get isOpen(): boolean {
		return this.props.open ?? true;
	}

	/** @internal The root wires how a new open state is written and reported. */
	bindCommit(commit: Commit): void {
		this.#commit = commit;
	}
	open(context?: Pick<StateChangeContext, 'event' | 'reason'>): void {
		this.#set(true, context);
	}
	close(context?: Pick<StateChangeContext, 'event' | 'reason'>): void {
		this.#set(false, context);
	}
	#set(open: boolean, context: Pick<StateChangeContext, 'event' | 'reason'> = {}): void {
		// Equality-gated: closing a closed alert is not a transition and reports nothing.
		if (open === this.isOpen) return;
		if (!open) this.#releaseFocus();
		if (this.#commit) this.#commit(open, { ...context, bond: this });
		else this.props.open = open;
	}
	/**
	 * A closed alert renders nothing, so focus inside it would drop to `<body>`. Before closing, move
	 * it to the next tabbable element after the alert in document order, else the previous one, else
	 * blur to `<body>` — the least surprising place for the next Tab to continue from.
	 */
	#releaseFocus(): void {
		const root = this.element;
		const active = typeof document === 'undefined' ? null : document.activeElement;
		if (!root || !(active instanceof HTMLElement) || !root.contains(active)) return;
		const outside = [...document.querySelectorAll<HTMLElement>(TABBABLE)].filter(
			(el) =>
				!root.contains(el) &&
				el.tabIndex >= 0 &&
				!el.closest('[inert], [hidden]') &&
				(el.checkVisibility?.({ visibilityProperty: true }) ?? true)
		);
		const next = outside.find(
			(el) => root.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING
		);
		const target = next ?? outside.at(-1);
		if (target) target.focus();
		else active.blur();
	}

	/** The root element, by the id it renders. */
	get element(): HTMLElement | undefined {
		return typeof document === 'undefined'
			? undefined
			: (document.getElementById(this.rootId) ?? undefined);
	}
}
