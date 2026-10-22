<script lang="ts">
	import { cardSubtitle } from './recipes';
	import type { CardSubtitleProps } from './types';

	const props: CardSubtitleProps = $props();
	const el = cardSubtitle(() => props);
</script>

<p {...el.attrs}>{@render props.children?.()}</p>
