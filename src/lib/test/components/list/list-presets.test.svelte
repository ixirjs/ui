<script lang="ts">
	import { ListGroup, ListItem, ListRoot, ListTitle } from '$ixirjs/ui/components/list';
	import type { ListPresets } from '$ixirjs/ui/components/list';

	let { presets = undefined }: { presets?: ListPresets } = $props();
</script>

<ListRoot data-testid="root" {presets}>
	<ListGroup data-testid="group">
		<ListTitle data-testid="title">Title</ListTitle>
		<ListItem data-testid="item">Item</ListItem>
	</ListGroup>
</ListRoot>
<ListItem data-testid="orphan">Outside any list</ListItem>
