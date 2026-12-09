<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import Basic from '../examples/basic.svelte';

	const { Story } = defineMeta({
		title: 'Atoms/Pagination',
		parameters: { layout: 'centered' }
	});
</script>

<!-- The example owns the markup and the bound page, so the story and the docs cannot drift apart. -->
<Story name="Basic">
	<Basic />
</Story>
