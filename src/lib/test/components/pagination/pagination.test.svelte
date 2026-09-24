<script lang="ts">
	import { Pagination, type PaginationBond } from '$ixirjs/ui/components/pagination';
	import type { StateChangeCallback } from '$ixirjs/ui/types';

	let {
		pageSize = 10,
		total = undefined,
		disabled = false,
		onpagechange = undefined
	}: {
		pageSize?: number;
		total?: number | undefined;
		disabled?: boolean;
		onpagechange?: StateChangeCallback<number, PaginationBond> | undefined;
	} = $props();
	let page = $state(1);
</script>

<Pagination.Root bind:page {pageSize} {total} {disabled} {onpagechange} data-testid="root">
	{#snippet children({ pagination })}
		<Pagination.Previous data-testid="previous">Previous</Pagination.Previous>
		<output data-testid="page">{pagination.page}</output>
		<output data-testid="page-count">{pagination.pageCount}</output>
		<Pagination.Next data-testid="next">Next</Pagination.Next>
	{/snippet}
</Pagination.Root>

<output data-testid="bound-page">{page}</output>
