<script lang="ts">
	import { cardBody } from './recipes';
	import type { CardContentProps } from './types';

	const props: CardContentProps = $props();
	const el = cardBody(() => props);
</script>

<div {...el.attrs}>{@render props.children?.()}</div>
