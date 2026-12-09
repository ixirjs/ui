<script lang="ts">
	import { kbdRoot } from './recipes';
	import type { KbdProps } from './types';

	const props: KbdProps = $props();

	// No `$props.id()`: a key derives no part ids, and the call would add a hydration marker.
	const { el } = kbdRoot('', {}, () => props);
</script>

<kbd {...el.attrs}>{@render props.children?.()}</kbd>
