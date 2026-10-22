<script lang="ts">
	import { cardMedia } from './recipes';
	import type { CardMediaProps } from './types';

	const props: CardMediaProps = $props();
	const el = cardMedia(() => props);
</script>

<div {...el.attrs}>{@render props.children?.()}</div>
