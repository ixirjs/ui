<script lang="ts">
	import { Breadcrumb } from '$ixirjs/ui/components/breadcrumb';

	let { label = undefined }: { label?: string } = $props();
</script>

<!-- Spread only when set: an explicit `undefined` is a consumer value and would win. -->
<Breadcrumb.Root {...label ? { 'aria-label': label } : {}}>
	<Breadcrumb.Item href="/">Home</Breadcrumb.Item>
	<Breadcrumb.Separator />
	<Breadcrumb.Item>Current</Breadcrumb.Item>
</Breadcrumb.Root>
