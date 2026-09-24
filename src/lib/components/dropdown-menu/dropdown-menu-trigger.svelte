<script lang="ts" generics="T extends HtmlElementTagName = 'button', B extends Base = Base">
	import { untrack } from 'svelte';
	import { createAttachmentKey } from 'svelte/attachments';
	import { BROWSER } from 'esm-env';
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { PresetModuleName } from '$ixirjs/ui/preset';
	import { clickTrigger, triggerAttrs } from '$ixirjs/ui/components/overlay/behavior.svelte';
	import { DropdownMenuContext, committedId, menuKeydown } from './bond.svelte';
	import { stageLanding } from './landing';
	import { hasQuery } from './query.svelte';
	import type { Base, HtmlElementTagName } from '$ixirjs/ui/authoring';
	import type { DropdownMenuTriggerProps } from './types';

	const bond = DropdownMenuContext.getOrThrow(
		'<DropdownMenu.Trigger /> must be used within a <DropdownMenu.Root />'
	);

	let {
		as = 'button' as T,
		children = undefined,
		...restProps
	}: DropdownMenuTriggerProps<T, B> = $props();

	const id = Kernel.id(bond.id, `${bond.name}-trigger`);
	const release = bond.attachPart('trigger', id);
	$effect(() => release);

	// A real `<button>` carries `disabled` and no redundant role; anything else gets `role="button"`.
	// The server never renders the element, so it keeps the role either way, as Popover's does.
	const isButton = BROWSER && untrack(() => as) === 'button';
	// APG select-only combobox: a Select keeps focus here while its listbox is open, so this is the
	// combobox and it names the highlighted option. (A Combobox's input control carries those
	// instead; its trigger stays a plain button.)
	const selectOnly = bond.profile.selection && !bond.profile.customSelections;
	const click = clickTrigger(bond);
	const navigate = menuKeydown(bond);

	// A menu opened from its button lands on its first item (APG menu button). A selection listbox
	// keeps its own highlight: focus stays here and the option is named by `aria-activedescendant`.
	function highlightFirst() {
		if (bond.isOpen && !bond.profile.selection) bond.roving.first();
	}

	function onclick(event: MouseEvent) {
		click.onclick(event);
		highlightFirst();
	}

	function onkeydown(event: KeyboardEvent) {
		// An arrow on a closed button opens it; the navigation below then lands first/last.
		const arrow = event.key === 'ArrowDown' || event.key === 'ArrowUp';
		if (arrow && !bond.isOpen && bond.triggerToggles && !bond.isDisabled) {
			bond.stageOpenChange({ event, reason: 'trigger' });
			bond.open();
			// A listbox with a committed value opens on it (APG select-only combobox), not an edge.
			const committed = committedId(bond);
			if (bond.isOpen && committed !== undefined) {
				event.preventDefault();
				bond.roving.goto(committed);
				return;
			}
			// The items register only once the content mounts, so the edge is staged for it.
			if (bond.isOpen) stageLanding(bond, event.key === 'ArrowUp' ? 'last' : 'first');
		}
		// Arrow / Home / End navigation and printable-key typeahead — what `navigationCapability`
		// and `typeaheadCapability` projected onto the `trigger` role.
		navigate(event);
		if (bond.isDisabled) return;
		if (event.key === 'Enter' || event.key === ' ') {
			// Open menu with a highlighted item: activate it. Otherwise the trigger's own gesture.
			const active = bond.isOpen ? bond.roving.activeItem : null;
			if (active) {
				event.preventDefault();
				active.element?.click();
			} else if (bond.triggerToggles) {
				click.onkeydown(event);
				highlightFirst();
			}
			return;
		}
		// Tab leaves: close, and let the browser move focus on as usual.
		if (event.key === 'Tab') {
			if (bond.isOpen) bond.close();
			return;
		}
		if (event.key === 'Escape') bond.close();
	}

	function activeDescendant() {
		const active = bond.roving.activeId;
		return active === null ? undefined : bond.itemDomId(active);
	}

	// Hover-opened menus start tracking the position before they open.
	function onpointerenter() {
		bond.tracking = true;
	}

	// A text control inside (`Combobox.Control`, `Select.Query`) is the combobox and owns its ARIA
	// and the tab stop (APG editable combobox); the trigger around it is then only a clickable
	// wrapper — no role, no tab stop, no popup state, or the input nests inside a second control.
	// ponytail: read from the DOM once at mount; a control toggled in later is not seen. Move to a
	// part id the control registers on the Bond if that ever matters.
	let wrapsInput = $state(false);
	const inputKey = createAttachmentKey();
	const detectInput = (node: HTMLElement) => {
		wrapsInput = node.querySelector('[role="combobox"]') !== null;
	};

	const bodyArg = { popover: bond };
	const el = Kernel.element(() => restProps, {
		preset: `${bond.name}.trigger` as PresetModuleName,
		class: 'flex w-fit cursor-pointer rounded-md p-2',
		state: bond,
		as: () => as,
		layer: () => bond.props.presets?.trigger,
		attrs: () => {
			const handlers = {
				onclick: bond.triggerToggles ? onclick : undefined,
				onkeydown,
				onpointerenter,
				[inputKey]: detectInput
			};
			if (wrapsInput) return { type: as === 'button' ? 'button' : undefined, id, ...handlers };
			// A query input elsewhere (in the content) is the combobox; this stays the button opening it.
			const combobox = selectOnly && !hasQuery(bond);
			return {
				type: as === 'button' ? 'button' : undefined,
				id,
				role: combobox ? 'combobox' : isButton ? '' : 'button',
				...triggerAttrs(bond, bond.ariaHasPopup),
				...(combobox ? { 'aria-activedescendant': activeDescendant() } : {}),
				disabled: isButton ? bond.isDisabled : undefined,
				...handlers
			};
		}
	});
	// Bound once: an identifier callee in `{@render}` compiles to a direct call — no snippet block,
	// no hydration anchor.
	const leaf = Kernel.render(el);
</script>

{@render leaf(el, children, bodyArg)}
