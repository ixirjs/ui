<script lang="ts">
	import { cardDescription } from './recipes';
	import type { CardDescriptionProps } from './types';

	const props: CardDescriptionProps = $props();
	const el = cardDescription(() => props);
</script>

<p {...el.attrs}>{@render props.children?.()}</p>
