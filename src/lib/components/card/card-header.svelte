<script lang="ts">
	import { cardHeader } from './recipes';
	import type { CardHeaderProps } from './types';

	const props: CardHeaderProps = $props();
	const el = cardHeader(() => props);
</script>

<div {...el.attrs}>{@render props.children?.()}</div>
