<script lang="ts">
	import { cardFooter } from './recipes';
	import type { CardFooterProps } from './types';

	const props: CardFooterProps = $props();
	const el = cardFooter(() => props);
</script>

<div {...el.attrs}>{@render props.children?.()}</div>
