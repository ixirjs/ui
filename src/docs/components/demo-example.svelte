<script lang="ts">
	// The Preview / Code panel. The segmented control picks Preview, Split or Code; the preview pane
	// stays mounted in every mode so switching views never discards the example's interaction state
	// (a Split/Code restore keeps the dialog you had open). Reset remounts it deliberately.
	import type { Snippet } from 'svelte';
	import type { ExampleLoader } from '$docs/utils/example-loader';
	import CodeBlock from './code-block.svelte';
	import PresetScope from '$docs/preset-scope.svelte';
	import { demoPresets } from '$docs/demo-presets';
	import { createCopier } from '$docs/utils';

	type Props = {
		title: string;
		description?: string | undefined;
		code?: string | undefined;
		// Lazy example-file loader — renders the .svelte file in the preview area
		component?: ExampleLoader | undefined;
		children?: Snippet;
	};

	let { title, description, code, component, children }: Props = $props();

	type View = 'preview' | 'split' | 'code';
	let view = $state<View>('preview');
	// Presets install at init, so switching one remounts the scope — see `PresetScope`.
	let presetKey = $state(demoPresets[0]!.key);
	// Bumping remounts the example, discarding any interaction state.
	let resetKey = $state(0);
	const activePreset = $derived(demoPresets.find((p) => p.key === presetKey) ?? demoPresets[0]!);
	const copier = createCopier();

	const hasCode = $derived(Boolean(code));
	const isSplit = $derived(view === 'split' && hasCode);

	const TAB =
		'cursor-pointer rounded-[5px] border-0 bg-transparent px-[11px] py-1 text-xs font-medium transition-colors';
</script>

<div class="flex flex-col gap-2">
	<div class="flex flex-col gap-0.5">
		<h3 class="text-foreground m-0 text-sm font-medium">{title}</h3>
		{#if description}
			<p class="text-muted-foreground m-0 text-[13px] leading-[1.55]">{description}</p>
		{/if}
	</div>

	<div class="border-border bg-surface overflow-hidden rounded-[11px] border">
		<div class="border-border flex flex-wrap items-center gap-x-2.5 gap-y-2 border-b px-2.5 py-2">
			<div
				class="border-border flex items-center gap-0.5 rounded-[7px] border p-0.5"
				role="group"
				aria-label="Example view"
			>
				<button
					type="button"
					aria-pressed={view === 'preview'}
					class={[
						TAB,
						view === 'preview'
							? 'bg-surface-2 text-foreground'
							: 'text-muted-foreground hover:text-foreground'
					]}
					onclick={() => (view = 'preview')}>Preview</button
				>
				{#if hasCode}
					<button
						type="button"
						aria-pressed={isSplit}
						class={[
							TAB,
							isSplit
								? 'bg-surface-2 text-foreground'
								: 'text-muted-foreground hover:text-foreground'
						]}
						onclick={() => (view = 'split')}>Split</button
					>
					<button
						type="button"
						aria-pressed={view === 'code'}
						class={[
							TAB,
							view === 'code'
								? 'bg-surface-2 text-foreground'
								: 'text-muted-foreground hover:text-foreground'
						]}
						onclick={() => (view = 'code')}>Code</button
					>
				{/if}
			</div>

			<div class="ml-auto flex items-center gap-1.5">
				<button
					type="button"
					onclick={() => resetKey++}
					aria-label="Reset example"
					title="Reset example"
					class="border-border text-muted-foreground hover:text-foreground hover:border-border-strong flex cursor-pointer items-center gap-1 rounded-md border bg-transparent px-2 py-[3px] text-[11px] transition-colors"
				>
					<svg
						width="11"
						height="11"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
						<path d="M3 3v5h5" />
					</svg>
					Reset
				</button>
				<span class="text-fg-faint text-[11px]">preset</span>
				{#each demoPresets as option (option.key)}
					<button
						type="button"
						onclick={() => (presetKey = option.key)}
						aria-pressed={presetKey === option.key}
						class={[
							'cursor-pointer rounded-md border bg-transparent px-2 py-[3px] text-[11px] transition-colors',
							presetKey === option.key
								? 'border-accent-line bg-accent-soft text-primary'
								: 'border-border text-muted-foreground hover:border-border-strong'
						]}>{option.label}</button
					>
				{/each}
			</div>
		</div>

		<div class={['flex flex-col', isSplit ? 'min-[900px]:flex-row' : '']}>
			<!--
				`data-example-preview` is a stable hook for e2e: the docs shell's own chrome (the sidebar
				tree, the mode toggles) uses the same roles and ARIA attributes as the components being
				demonstrated, so an unscoped `getByRole` matches the navigation before the example.
				Scoping to this attribute keeps those tests pinned to the demo without depending on
				layout classes.
			-->
			<div
				data-example-preview
				class={[
					'bg-bg-subtle flex min-h-[220px] items-center justify-center overflow-hidden p-8',
					isSplit ? 'min-[900px]:w-1/2' : '',
					view === 'code' ? 'hidden' : ''
				]}
			>
				{#key `${presetKey}:${resetKey}`}
					<PresetScope preset={activePreset.preset}>
						{#if component}
							{#await component()}
								<div class="bg-muted h-8 w-32 animate-pulse rounded"></div>
							{:then mod}
								{@const Example = mod.default}
								<Example />
							{/await}
						{:else if children}
							{@render children()}
						{/if}
					</PresetScope>
				{/key}
			</div>

			{#if hasCode}
				<div
					class={[
						'bg-code-bg min-w-0',
						isSplit
							? 'min-[900px]:w-1/2 min-[900px]:border-l border-t min-[900px]:border-t-0'
							: 'border-t',
						view === 'preview' ? 'hidden' : ''
					]}
				>
					{#if code}
						<div class="border-border flex items-center justify-between border-b px-3 py-2">
							<span class="text-muted-foreground font-mono text-[11px]">svelte</span>
							<button
								type="button"
								onclick={() => copier.run(code)}
								class="border-border bg-surface text-muted-foreground hover:text-foreground cursor-pointer rounded-md border px-2 py-[3px] text-[11px] transition-colors"
								>{copier.label()}</button
							>
						</div>
						<CodeBlock lang="svelte" {code} showLeftBorder={false} />
					{/if}
				</div>
			{/if}
		</div>
	</div>
</div>
