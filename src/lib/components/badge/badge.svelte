<script lang="ts">
	import { badgeRoot } from './recipes';
	import type { BadgeProps } from './types';

	const props: BadgeProps = $props();

	// No `$props.id()`: a badge derives no part ids, and the call would add a hydration marker.
	const { el } = badgeRoot('', {}, () => props);
</script>

<span {...el.attrs}>{@render props.children?.()}</span>
