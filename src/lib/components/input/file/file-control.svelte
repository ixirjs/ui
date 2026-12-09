<script lang="ts">
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import { useControl } from '../shared';
	import { label } from '../labels';
	import type { InputFileControlProps } from '../types';

	// The native input is the form control (`name`, `required`, the files a POST carries) but not
	// the thing a user reaches: it is `sr-only` and out of the tab order. The visible trigger is the
	// focusable, named element, so the control identity (`id`, which `<label for>` names) and every
	// `aria-*` land on it. `type === 'file'` is declared to the bond through `useControl`.
	let {
		class: klass = '',
		files = $bindable<File[]>([]),
		accept = undefined,
		multiple = false,
		disabled = false,
		placeholder = undefined,
		labels = undefined,
		triggerContent = undefined,
		preset = undefined,
		onchange = undefined,
		oninput = undefined,
		onfileschange = undefined,
		...restProps
	}: InputFileControlProps = $props();

	// restProps is split, never duplicated: `id`, `aria-*` and `onblur` (Field.Control marks the
	// field touched from it) go to the trigger, everything else — `name`, `required`,
	// `data-testid` and friends — stays on the native input.
	const control = useControl({
		preset: () => undefined,
		restProps: () => restProps,
		type: () => 'file'
	});

	let inputEl = $state<HTMLInputElement>();

	const split = $derived.by(() => {
		const trigger: Record<string, unknown> = {};
		const native: Record<string, unknown> = {};
		for (const [key, value] of Object.entries(control.attrs)) {
			const toTrigger = key === 'id' || key === 'onblur' || key.startsWith('aria-');
			(toTrigger ? trigger : native)[key] = value;
		}
		return { trigger, native };
	});

	const hasFiles = $derived(files.length > 0);

	function formatSize(bytes: number): string {
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
		return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
	}

	function handleChange(event: Event) {
		onchange?.(event);
		if (event.defaultPrevented) return;

		files = Array.from((event.currentTarget as HTMLInputElement).files ?? []);
		control.setFiles(files);
		control.notify(onfileschange, files, event, 'change');
	}

	function openPicker() {
		if (!disabled) inputEl?.click();
	}

	function clearFiles(event: MouseEvent) {
		event.stopPropagation();
		files = [];
		if (inputEl) inputEl.value = '';
		control.setFiles(files);
		control.notify(onfileschange, files, event, 'clear');
	}

	// The trigger IS its <button>; the preset only ever styled it.
	const el = Kernel.element(() => ({ class: klass, preset }), {
		preset: 'input.file',
		class:
			'text-foreground flex h-full w-full flex-1 cursor-pointer items-center gap-2 bg-transparent px-2 text-left outline-none disabled:cursor-not-allowed',
		attrs: () => ({ type: 'button', disabled, onclick: openPicker })
	});
	const triggerContentSnippet = $derived(triggerContent ?? (hasFiles ? filesSummary : emptyPrompt));
</script>

<!-- hidden native file input -->
<input
	bind:this={inputEl}
	type="file"
	{accept}
	{multiple}
	{disabled}
	class="sr-only"
	tabindex={-1}
	aria-hidden="true"
	{...split.native}
	onchange={handleChange}
	{oninput}
/>

<button {...el.attrs} {...split.trigger}>
	{@render triggerContentSnippet({ files, hasFiles, open: openPicker })}
</button>

<!-- A sibling of the trigger, never inside it: a button nested in a button is invalid markup and
     neither is reachable on its own. Only the default summary gets one, as before. -->
{@render (!triggerContent && hasFiles ? clearButton : undefined)?.()}

{#snippet filesSummary()}
	{@render (files.length === 1 ? singleFile : multipleFiles)()}
{/snippet}

{#snippet clearButton()}
	<button
		type="button"
		onclick={clearFiles}
		{disabled}
		aria-label={label(labels, 'clearFiles')}
		class="text-muted-foreground hover:text-foreground shrink-0 cursor-pointer pr-2 transition-colors disabled:cursor-not-allowed"
	>
		<svg viewBox="0 0 16 16" fill="none" class="h-3.5 w-3.5" aria-hidden="true">
			<path
				d="M3 3l10 10M13 3L3 13"
				stroke="currentColor"
				stroke-width="1.5"
				stroke-linecap="round"
			/>
		</svg>
	</button>
{/snippet}

{#snippet singleFile()}
	{@const f = files[0]!}
	{@const ext = f.name.split('.').pop()?.toUpperCase() ?? ''}
	<span class="bg-primary/10 text-primary rounded px-1.5 py-0.5 font-mono text-xs font-medium">
		{ext}
	</span>
	<span class="min-w-0 flex-1 truncate text-sm">{f.name}</span>
	<span class="text-muted-foreground shrink-0 text-xs">{formatSize(f.size)}</span>
{/snippet}

{#snippet multipleFiles()}
	<span class="min-w-0 flex-1 truncate text-sm">{label(labels, 'filesSelected')(files.length)}</span
	>
	<span class="text-muted-foreground shrink-0 text-xs">
		{formatSize(files.reduce((a, f) => a + f.size, 0))}
	</span>
{/snippet}

{#snippet emptyPrompt()}
	<svg
		viewBox="0 0 16 16"
		fill="none"
		class="text-muted-foreground h-4 w-4 shrink-0"
		aria-hidden="true"
	>
		<path
			d="M2 12V9l4-4 3 3 2-2 3 3v3H2z"
			stroke="currentColor"
			stroke-width="1.2"
			stroke-linejoin="round"
		/>
		<circle cx="11" cy="4" r="1.5" stroke="currentColor" stroke-width="1.2" />
	</svg>
	<span class="text-muted-foreground flex-1 text-sm"
		>{placeholder ?? label(labels, 'chooseFile')}</span
	>
{/snippet}
