<script lang="ts">
	import DocsNavSidebar from '$docs/docs-nav-sidebar.svelte';
	import DocsTocSidebar from '$docs/docs-toc-sidebar.svelte';
	import { allNavItems, isActive } from '$docs/nav';
	import PageNavigation from '$docs/components/page-navigation.svelte';
	import { createCopier } from '$docs/utils';
	import { page } from '$app/state';

	let { children } = $props();

	type TocEntry = { id: string; text: string };
	let toc = $state<TocEntry[]>([]);
	let activeId = $state('');
	let mainEl = $state<HTMLElement | undefined>(undefined);
	let mobileNavOpen = $state(false);

	const pathname = $derived(page.url.pathname);
	const copier = createCopier();

	// The same two tools the desktop TOC column carries, reachable where that column is hidden.
	const markdownHref = $derived(`${pathname.replace(/\/$/, '')}/llms.txt`);
	const issueHref = $derived(
		`https://github.com/ixirjs/ui/issues/new?title=${encodeURIComponent(`Docs: ${pathname}`)}`
	);

	// Shown next to the mobile menu button — the design's `crumbLabel`. Exact match first: the last
	// prefix match on a component page is the catalog, not the component.
	const crumbLabel = $derived(
		allNavItems.find((item) => item.href === pathname)?.label ??
			allNavItems.filter((item) => isActive(pathname, item.href)).pop()?.label ??
			'Docs'
	);

	// Component pages get prev/next from `DocComponentPage`; every other docs page gets it here, in
	// sidebar order, so a guide is never a dead end.
	const ownsNavigation = $derived(/^\/docs\/components\/.+/.test(pathname));
	const siblings = $derived.by(() => {
		const at = allNavItems.findIndex((item) => item.href === pathname);
		return at < 0 ? {} : { prev: allNavItems[at - 1], next: allNavItems[at + 1] };
	});

	$effect(() => {
		void pathname;
		mobileNavOpen = false;
	});

	$effect(() => {
		void pathname;
		let observer: IntersectionObserver | undefined;

		const frame = requestAnimationFrame(() => {
			if (!mainEl) return;
			const headings = Array.from(mainEl.querySelectorAll('h2[id]'));
			// The heading owns a trailing `#` anchor, and Svelte's block anchors are comment nodes whose
			// `textContent` is their marker text — so the label is read off a clone with both removed.
			toc = headings.map((h) => {
				const clone = h.cloneNode(true) as HTMLElement;
				clone.querySelectorAll('[data-anchor]').forEach((node) => node.remove());
				return { id: h.id, text: (clone.textContent ?? '').trim() };
			});
			activeId = headings[0]?.id ?? '';

			observer = new IntersectionObserver(
				(entries) => {
					for (const entry of entries) {
						if (entry.isIntersecting) {
							activeId = entry.target.id;
							break;
						}
					}
				},
				{ rootMargin: '-20% 0px -60% 0px', threshold: 0 }
			);
			headings.forEach((h) => observer!.observe(h));
		});

		return () => {
			cancelAnimationFrame(frame);
			observer?.disconnect();
		};
	});
</script>

<!-- 232 / content / 200 with a 40px gutter. The TOC column drops at 1180px, the nav column at 900. -->
<div
	class="mx-auto grid w-full max-w-[1480px] grid-cols-[232px_minmax(0,1fr)_200px] items-start gap-10 px-5 max-[1180px]:grid-cols-[232px_minmax(0,1fr)] max-[899px]:grid-cols-[minmax(0,1fr)] max-[899px]:gap-0"
>
	<!-- Below 900px: the sidebar collapses into a menu button. -->
	<div class="border-border flex items-center gap-2.5 border-b py-2.5 min-[900px]:hidden">
		<button
			type="button"
			onclick={() => (mobileNavOpen = !mobileNavOpen)}
			aria-expanded={mobileNavOpen}
			class="border-border bg-surface text-foreground flex cursor-pointer items-center gap-2 rounded-[7px] border px-[11px] py-[7px] text-[13px]"
		>
			<svg
				width="14"
				height="14"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				aria-hidden="true"
			>
				<path d="M4 6h16M4 12h16M4 18h16" />
			</svg>
			Docs menu
		</button>
		<span class="text-muted-foreground truncate text-[13px]">{crumbLabel}</span>
	</div>

	<DocsNavSidebar {pathname} bind:open={mobileNavOpen} />

	<main bind:this={mainEl} class="docs-scroll min-w-0 pt-7 pb-18">
		<!-- The TOC column drops below 1180px, so the page needs its own "On this page" there. The
		     same entries and tools as the desktop sidebar, in a disclosure so long pages stay tidy. -->
		{#if toc.length > 0}
			<details
				class="group border-border bg-surface mb-6 rounded-[9px] border px-3.5 py-2.5 min-[1180px]:hidden"
			>
				<summary
					class="text-muted-foreground flex cursor-pointer list-none items-center gap-2 text-[12.5px] font-medium select-none [&::-webkit-details-marker]:hidden"
				>
					On this page
					<svg
						width="11"
						height="11"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						stroke-linecap="round"
						stroke-linejoin="round"
						class="transition-transform group-open:rotate-180"
						aria-hidden="true"
					>
						<path d="m6 9 6 6 6-6" />
					</svg>
				</summary>
				<div class="flex flex-col gap-px">
					<div class="border-border mt-2.5 flex flex-col gap-px border-t pt-2.5">
						{#each toc as entry (entry.id)}
							<a
								href="#{entry.id}"
								class={[
									'border-l-2 px-2.5 py-[5px] text-[13px] transition-colors',
									activeId === entry.id
										? 'text-foreground border-l-primary font-medium'
										: 'border-l-border text-muted-foreground hover:text-foreground'
								]}>{entry.text}</a
							>
						{/each}
						<div class="border-border mt-2 flex items-center gap-4 border-t px-2.5 pt-2.5">
							<button
								type="button"
								onclick={() => copier.run(fetch(markdownHref).then((r) => r.text()))}
								class="text-muted-foreground hover:text-foreground cursor-pointer border-0 bg-transparent p-0 text-left text-[12.5px] transition-colors"
								>{copier.label('', 'Copy as Markdown')}</button
							>
							<a
								href={issueHref}
								target="_blank"
								rel="noopener noreferrer"
								class="text-muted-foreground hover:text-foreground text-[12.5px] transition-colors"
								>Report a problem</a
							>
						</div>
					</div>
				</div>
			</details>
		{/if}
		{@render children?.()}
		{#if !ownsNavigation}
			<PageNavigation prev={siblings.prev} next={siblings.next} />
		{/if}
	</main>

	<DocsTocSidebar {toc} {activeId} {pathname} />
</div>
