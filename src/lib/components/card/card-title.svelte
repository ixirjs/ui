<script lang="ts">
	import { cardTitle } from './recipes';
	import type { CardTitleProps } from './types';

	const props: CardTitleProps = $props();
	const el = cardTitle(() => props);
</script>

<h3 {...el.attrs}>{@render props.children?.()}</h3>
